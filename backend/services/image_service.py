from __future__ import annotations

import json
import mimetypes
import re
from pathlib import Path
from typing import Any
from urllib.parse import quote

from services.building_registry import (
    BuildingServiceError,
    ResourceNotFoundError,
    get_registered_building,
    resolve_building_images_dir,
)

ALLOWED_IMAGE_EXTENSIONS: frozenset[str] = frozenset(
    {".jpg", ".jpeg", ".png", ".webp", ".avif"}
)

# Chặn hoàn toàn ký tự điều khiển và ký tự đường dẫn, nhưng cho phép tên file có dấu hoặc ngoặc đơn (1)
SAFE_FILENAME_PATTERN = re.compile(r'^[^\x00-\x1f/\\:*?"<>|]{1,200}$')

DEFAULT_CATEGORIES: list[dict[str, str]] = [
    {"id": "overview", "label": "Toàn cảnh công trình", "folder": "overview"},
    {"id": "interior", "label": "Không gian kiến trúc", "folder": "interior"},
    {"id": "details", "label": "Chi tiết kiến trúc", "folder": "details"},
    {"id": "condition", "label": "Hiện trạng công trình", "folder": "condition"},
]

CATEGORY_FOLDER_MAP: dict[str, str] = {
    item["id"]: item["folder"] for item in DEFAULT_CATEGORIES
}
ALLOWED_SUBFOLDERS: tuple[str, ...] = (
    "overview",
    "interior",
    "details",
    "condition",
    "featured",
)


class InvalidImageFilenameError(BuildingServiceError):
    def __init__(self, filename: str) -> None:
        super().__init__(
            f"Tên tệp hình ảnh không hợp lệ: '{filename}'.",
            status_code=400,
        )


def _validate_filename(filename: str) -> str:
    cleaned = filename.strip()
    if (
        not cleaned
        or cleaned.startswith(".")
        or Path(cleaned).name != cleaned
        or "/" in cleaned
        or "\\" in cleaned
        or ".." in cleaned
        or not SAFE_FILENAME_PATTERN.match(cleaned)
    ):
        raise InvalidImageFilenameError(filename)

    if Path(cleaned).suffix.lower() not in ALLOWED_IMAGE_EXTENSIONS:
        raise InvalidImageFilenameError(filename)

    return cleaned


def _humanize_filename(filename: str) -> str:
    stem = Path(filename).stem
    normalized = re.sub(r"[-_]+", " ", stem).strip()
    return normalized[:1].upper() + normalized[1:] if normalized else filename


def _build_image_version_token(file_path: Path) -> str:
    """Tạo mã phiên bản theo thời gian sửa đổi + dung lượng để tránh trình duyệt giữ ảnh cũ trong cache."""
    stat = file_path.stat()
    return f"{stat.st_mtime_ns}-{stat.st_size}"


def _build_image_url(
    building_id: str,
    filename: str,
    category: str | None = None,
    version: str | None = None,
) -> str:
    encoded_name = quote(filename)
    base_url = f"/api/buildings/{building_id}/images/{encoded_name}"
    query_parts: list[str] = []
    if category and category in ALLOWED_SUBFOLDERS:
        query_parts.append(f"category={quote(category)}")
    if version:
        query_parts.append(f"v={quote(version)}")
    if query_parts:
        return f"{base_url}?{'&'.join(query_parts)}"
    return base_url


def _ensure_safe_image_path(candidate: Path, building_images_dir: Path) -> Path:
    resolved_root = building_images_dir.resolve()
    resolved_candidate = candidate.resolve()

    if not resolved_candidate.is_relative_to(resolved_root):
        raise ResourceNotFoundError("Đường dẫn tệp hình ảnh nằm ngoài thư mục cho phép.")
    if resolved_candidate.suffix.lower() not in ALLOWED_IMAGE_EXTENSIONS:
        raise ResourceNotFoundError("Định dạng tệp hình ảnh không được hỗ trợ.")
    if not resolved_candidate.is_file():
        raise ResourceNotFoundError("Không tìm thấy tệp hình ảnh trên máy chủ.")
    if resolved_candidate.stat().st_size <= 0:
        raise ResourceNotFoundError("Tệp hình ảnh hiện đang trống (0 byte).")

    return resolved_candidate


def _load_gallery_json(building_images_dir: Path) -> dict[str, Any]:
    gallery_file = building_images_dir / "gallery.json"
    if not gallery_file.is_file():
        return {}
    try:
        with gallery_file.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
            return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def _locate_image_for_category(
    building_images_dir: Path,
    filename: str,
    folder_hint: str | None = None,
) -> tuple[Path, str | None] | None:
    search_folders: list[str | None] = []
    if folder_hint and folder_hint in ALLOWED_SUBFOLDERS:
        search_folders.append(folder_hint)
    for folder in ALLOWED_SUBFOLDERS:
        if folder not in search_folders:
            search_folders.append(folder)
    search_folders.append(None)

    for folder in search_folders:
        candidate = (
            (building_images_dir / folder / filename)
            if folder
            else (building_images_dir / filename)
        )
        if candidate.is_file():
            safe_path = _ensure_safe_image_path(candidate, building_images_dir)
            return safe_path, folder
    return None


def _normalize_categories(raw_categories: Any) -> list[dict[str, str]]:
    if not isinstance(raw_categories, list) or not raw_categories:
        return [dict(item) for item in DEFAULT_CATEGORIES]

    valid_ids = {item["id"] for item in DEFAULT_CATEGORIES}
    normalized: list[dict[str, str]] = []
    seen: set[str] = set()

    for entry in raw_categories:
        if not isinstance(entry, dict):
            continue
        cat_id = str(entry.get("id", "")).strip()
        if cat_id not in valid_ids or cat_id in seen:
            continue
        default_entry = next(item for item in DEFAULT_CATEGORIES if item["id"] == cat_id)
        normalized.append(
            {
                "id": cat_id,
                "label": str(entry.get("label") or default_entry["label"]).strip(),
                "folder": str(entry.get("folder") or default_entry["folder"]).strip(),
            }
        )
        seen.add(cat_id)

    for default_entry in DEFAULT_CATEGORIES:
        if default_entry["id"] not in seen:
            normalized.append(dict(default_entry))

    return normalized


def get_building_images_metadata(building_id: str) -> dict[str, Any]:
    """
    API 1: Lấy metadata và danh sách hình ảnh theo `building_id`.
    Đọc thông tin từ `gallery.json` và tự động nhận diện thêm các ảnh thực tế
    mới bổ sung trong 4 thư mục nhóm (`overview`, `interior`, `details`, `condition`).
    Không tạo ảnh giả nếu thư mục chưa có ảnh.
    """
    safe_id, record = get_registered_building(building_id)
    building_images_dir = resolve_building_images_dir(safe_id)
    gallery_data = _load_gallery_json(building_images_dir)

    categories = _normalize_categories(gallery_data.get("categories"))
    building_name = str(gallery_data.get("building_name") or record["name"]).strip()

    images: list[dict[str, Any]] = []
    tracked_keys: set[tuple[str, str]] = set()
    category_counts: dict[str, int] = {cat["id"]: 0 for cat in categories}

    # 1. Đọc danh sách ảnh có khai báo metadata trong gallery.json
    raw_images = gallery_data.get("images")
    if isinstance(raw_images, list):
        for idx, item in enumerate(raw_images):
            if not isinstance(item, dict):
                continue

            category = str(item.get("category", "")).strip()
            if category not in CATEGORY_FOLDER_MAP:
                continue

            raw_filename = str(item.get("filename", "")).strip()
            try:
                safe_filename = _validate_filename(raw_filename)
            except InvalidImageFilenameError:
                continue

            folder = CATEGORY_FOLDER_MAP[category]
            located = _locate_image_for_category(building_images_dir, safe_filename, folder)
            if located is None:
                continue

            file_path, matched_folder = located
            key = (category, safe_filename.lower())
            if key in tracked_keys:
                continue
            tracked_keys.add(key)

            order_val = item.get("order")
            order_num = order_val if isinstance(order_val, int) else (idx + 1)

            images.append(
                {
                    "id": str(item.get("id") or f"{category}-{idx + 1:02d}"),
                    "category": category,
                    "title": str(item.get("title") or _humanize_filename(safe_filename)).strip(),
                    "filename": safe_filename,
                    "description": str(item.get("description") or "").strip(),
                    "order": order_num,
                    "is_featured": bool(item.get("is_featured", False)),
                    "size": file_path.stat().st_size,
                    "url": _build_image_url(
                        safe_id,
                        safe_filename,
                        matched_folder or folder,
                        version=_build_image_version_token(file_path),
                    ),
                }
            )

    # 2. Tự động nhận diện các tệp ảnh thực tế nằm trong 4 thư mục phân loại chưa khai báo trong gallery.json
    if building_images_dir.is_dir():
        for cat in categories:
            cat_id = cat["id"]
            folder_name = cat["folder"]
            if folder_name not in ALLOWED_SUBFOLDERS:
                continue
            folder_path = building_images_dir / folder_name
            if not folder_path.is_dir():
                continue

            discovered_files = sorted(
                (
                    entry
                    for entry in folder_path.iterdir()
                    if entry.is_file()
                    and not entry.name.startswith(".")
                    and entry.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS
                    and entry.stat().st_size > 0
                ),
                key=lambda p: p.name.lower(),
            )

            next_order = (
                max((img["order"] for img in images if img["category"] == cat_id), default=0) + 1
            )

            for entry in discovered_files:
                try:
                    safe_filename = _validate_filename(entry.name)
                except InvalidImageFilenameError:
                    continue

                key = (cat_id, safe_filename.lower())
                if key in tracked_keys:
                    continue
                tracked_keys.add(key)

                images.append(
                    {
                        "id": f"{cat_id}-{Path(safe_filename).stem}",
                        "category": cat_id,
                        "title": _humanize_filename(safe_filename),
                        "filename": safe_filename,
                        "description": "",
                        "order": next_order,
                        "is_featured": False,
                        "size": entry.stat().st_size,
                        "url": _build_image_url(
                            safe_id,
                            safe_filename,
                            folder_name,
                            version=_build_image_version_token(entry),
                        ),
                    }
                )
                next_order += 1

    # Sắp xếp ảnh theo thứ tự hiển thị (order -> filename)
    images.sort(key=lambda img: (img["category"], img["order"], img["filename"].lower()))

    for img in images:
        if img["category"] in category_counts:
            category_counts[img["category"]] += 1

    # 3. Xác định ảnh nổi bật (featured) nếu có khai báo hoặc đặt trong thư mục featured/
    featured_image: dict[str, Any] | None = None
    raw_featured = gallery_data.get("featured")
    if isinstance(raw_featured, dict) and raw_featured.get("filename"):
        try:
            feat_filename = _validate_filename(str(raw_featured["filename"]))
            located = _locate_image_for_category(building_images_dir, feat_filename, "featured")
            if located is not None:
                feat_path, feat_folder = located
                featured_image = {
                    "id": str(raw_featured.get("id") or "featured-01"),
                    "title": str(
                        raw_featured.get("title") or _humanize_filename(feat_filename)
                    ).strip(),
                    "filename": feat_filename,
                    "description": str(raw_featured.get("description") or "").strip(),
                    "size": feat_path.stat().st_size,
                    "url": _build_image_url(
                        safe_id,
                        feat_filename,
                        feat_folder or "featured",
                        version=_build_image_version_token(feat_path),
                    ),
                }
        except InvalidImageFilenameError:
            featured_image = None
    elif (building_images_dir / "featured").is_dir():
        featured_files = sorted(
            (
                entry
                for entry in (building_images_dir / "featured").iterdir()
                if entry.is_file()
                and not entry.name.startswith(".")
                and entry.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS
                and entry.stat().st_size > 0
            ),
            key=lambda p: p.name.lower(),
        )
        if featured_files:
            first_featured = featured_files[0]
            try:
                feat_filename = _validate_filename(first_featured.name)
                featured_image = {
                    "id": f"featured-{Path(feat_filename).stem}",
                    "title": _humanize_filename(feat_filename),
                    "filename": feat_filename,
                    "description": "",
                    "size": first_featured.stat().st_size,
                    "url": _build_image_url(
                        safe_id,
                        feat_filename,
                        "featured",
                        version=_build_image_version_token(first_featured),
                    ),
                }
            except InvalidImageFilenameError:
                featured_image = None

    if featured_image is None:
        flagged = next((img for img in images if img.get("is_featured")), None)
        if flagged is not None:
            featured_image = {
                "id": flagged["id"],
                "title": flagged["title"],
                "filename": flagged["filename"],
                "description": flagged["description"],
                "size": flagged["size"],
                "url": flagged["url"],
            }

    categories_with_counts = [
        {
            "id": cat["id"],
            "label": cat["label"],
            "folder": cat["folder"],
            "count": category_counts.get(cat["id"], 0),
        }
        for cat in categories
    ]

    return {
        "success": True,
        "building_id": safe_id,
        "building_name": building_name,
        "total": len(images),
        "categories": categories_with_counts,
        "featured": featured_image,
        "images": images,
    }


def get_building_image_file_descriptor(
    building_id: str,
    filename: str,
    category_hint: str | None = None,
) -> tuple[Path, str]:
    """
    API 2: Xác định đường dẫn tệp ảnh an toàn và MIME type để trả về Frontend.
    Chặn hoàn toàn path traversal và chỉ cho phép tệp ảnh thuộc công trình đã đăng ký.
    """
    safe_id, _ = get_registered_building(building_id)
    safe_filename = _validate_filename(filename)
    building_images_dir = resolve_building_images_dir(safe_id)

    if not building_images_dir.exists() or not building_images_dir.is_dir():
        raise ResourceNotFoundError(
            f"Thư mục hình ảnh của công trình '{safe_id}' chưa tồn tại trên máy chủ."
        )

    folder_hint: str | None = None
    if category_hint:
        cleaned_hint = category_hint.strip().lower()
        if cleaned_hint in ALLOWED_SUBFOLDERS:
            folder_hint = cleaned_hint
        elif cleaned_hint in CATEGORY_FOLDER_MAP:
            folder_hint = CATEGORY_FOLDER_MAP[cleaned_hint]

    # Nếu chưa có gợi ý thư mục, thử tra trong gallery.json để ưu tiên đúng thư mục khai báo
    if folder_hint is None:
        gallery_data = _load_gallery_json(building_images_dir)
        raw_images = gallery_data.get("images")
        if isinstance(raw_images, list):
            for item in raw_images:
                if (
                    isinstance(item, dict)
                    and str(item.get("filename", "")).strip().lower() == safe_filename.lower()
                ):
                    cat = str(item.get("category", "")).strip()
                    if cat in CATEGORY_FOLDER_MAP:
                        folder_hint = CATEGORY_FOLDER_MAP[cat]
                        break

    located = _locate_image_for_category(building_images_dir, safe_filename, folder_hint)
    if located is None:
        raise ResourceNotFoundError(
            f"Không tìm thấy hình ảnh '{safe_filename}' của công trình '{safe_id}'."
        )

    file_path, _ = located
    mime_type, _ = mimetypes.guess_type(str(file_path))
    return file_path, mime_type or "application/octet-stream"
