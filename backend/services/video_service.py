from __future__ import annotations

import json
import mimetypes
from pathlib import Path
from typing import Any

from config import BuildingRecord, Config
from services.building_registry import (
    ResourceNotFoundError,
    get_registered_building,
    resolve_building_video_candidates,
)

ALLOWED_VIDEO_EXTENSIONS: frozenset[str] = frozenset({".mp4"})
DEFAULT_LOCATION_VIDEO_FILENAME = "location.mp4"
PREFERRED_INTRO_VIDEO_FILENAMES: tuple[str, ...] = ("introduction.mp4", "intro.mp4")

VIDEO_MIME_TYPES: dict[str, str] = {
    ".mp4": "video/mp4",
}


def _ensure_safe_video_file(
    candidate: Path,
    building_video_dir: Path,
    storage_root: Path | None = None,
) -> Path:
    """Đảm bảo tệp video nằm trực tiếp trong thư mục video được phép và hợp lệ."""
    resolved_root = (storage_root or Config.VIDEO_STORAGE_DIR).resolve()
    resolved_dir = building_video_dir.resolve()
    resolved_candidate = candidate.resolve()

    if resolved_candidate.parent != resolved_dir:
        raise ResourceNotFoundError("Đường dẫn tệp video không hợp lệ.")
    if not resolved_candidate.is_relative_to(resolved_root):
        raise ResourceNotFoundError("Tệp video nằm ngoài thư mục lưu trữ cho phép.")
    if resolved_candidate.suffix.lower() not in ALLOWED_VIDEO_EXTENSIONS:
        raise ResourceNotFoundError("Chỉ hỗ trợ phát tệp video định dạng MP4.")
    if not resolved_candidate.is_file():
        raise ResourceNotFoundError("Không tìm thấy tệp video của công trình trên máy chủ.")
    if resolved_candidate.stat().st_size <= 0:
        raise ResourceNotFoundError("Tệp video hiện đang trống (0 byte).")

    return resolved_candidate


def _load_video_json(building_video_dir: Path) -> dict[str, Any]:
    metadata_file = building_video_dir / "video.json"
    if not metadata_file.is_file():
        return {}
    try:
        with metadata_file.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
            return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def _find_video_file(
    building_video_dir: Path,
    configured_filename: str,
    storage_root: Path | None = None,
    excluded_filenames: frozenset[str] | None = None,
) -> Path:
    if not building_video_dir.exists() or not building_video_dir.is_dir():
        raise ResourceNotFoundError("Thư mục lưu trữ video của công trình chưa tồn tại.")

    if configured_filename:
        safe_name = Path(configured_filename).name
        if safe_name != configured_filename:
            raise ResourceNotFoundError("Tên tệp video trong cấu hình không hợp lệ.")
        return _ensure_safe_video_file(
            building_video_dir / safe_name,
            building_video_dir,
            storage_root,
        )

    excluded = excluded_filenames or frozenset({DEFAULT_LOCATION_VIDEO_FILENAME})

    candidates = sorted(
        (
            entry
            for entry in building_video_dir.iterdir()
            if entry.is_file()
            and not entry.name.startswith(".")
            and entry.name.lower() not in excluded
            and entry.suffix.lower() in ALLOWED_VIDEO_EXTENSIONS
            and entry.stat().st_size > 0
        ),
        key=lambda p: (
            0 if p.name.lower() in PREFERRED_INTRO_VIDEO_FILENAMES else 1,
            p.name.lower(),
        ),
    )

    if not candidates:
        raise ResourceNotFoundError("Chưa có tệp video MP4 nào cho công trình này.")

    return _ensure_safe_video_file(candidates[0], building_video_dir, storage_root)


def _resolve_intro_video_context(
    building_id: str,
) -> tuple[str, BuildingRecord, dict[str, Any], Path]:
    """
    Tìm thư mục chứa video giới thiệu hợp lệ và `video.json` của công trình theo `building_id`.
    Hỗ trợ đồng thời `storage/videos/<dir>/` và `storage/video/<dir>/` (tương thích ngược),
    đồng thời tự động loại trừ tệp video vị trí (`location.mp4`).
    """
    safe_id, record = get_registered_building(building_id)
    location_name = (
        str(record.get("location_video_filename") or DEFAULT_LOCATION_VIDEO_FILENAME)
        .strip()
        .lower()
        or DEFAULT_LOCATION_VIDEO_FILENAME
    )
    excluded_names = frozenset({DEFAULT_LOCATION_VIDEO_FILENAME, location_name})

    candidates = resolve_building_video_candidates(safe_id)
    last_error: ResourceNotFoundError | None = None
    fallback_video_json: dict[str, Any] = {}

    for storage_root, building_video_dir in candidates:
        if not building_video_dir.is_dir():
            continue

        video_json = _load_video_json(building_video_dir)
        if video_json and not fallback_video_json:
            fallback_video_json = video_json

        configured_filename = (
            str(video_json.get("filename") or "").strip()
            or str(record.get("video_filename") or "").strip()
        )
        try:
            file_path = _find_video_file(
                building_video_dir,
                configured_filename,
                storage_root=storage_root,
                excluded_filenames=excluded_names,
            )
            return safe_id, record, (video_json or fallback_video_json), file_path
        except ResourceNotFoundError as exc:
            last_error = exc

    if last_error is not None:
        raise last_error

    raise ResourceNotFoundError("Thư mục lưu trữ video của công trình chưa tồn tại.")


def _normalize_source(raw_source: Any) -> dict[str, str]:
    if not isinstance(raw_source, dict):
        return {
            "original_title": "",
            "author": "",
            "platform": "",
            "url": "",
        }
    return {
        "original_title": str(raw_source.get("original_title") or "").strip(),
        "author": str(raw_source.get("author") or "").strip(),
        "platform": str(raw_source.get("platform") or "").strip(),
        "url": str(raw_source.get("url") or "").strip(),
    }


def get_building_video_metadata(building_id: str) -> dict[str, Any]:
    """
    API 1: Lấy thông tin metadata & nguồn video theo `building_id`.
    GET /api/buildings/{building_id}/video
    """
    safe_id, record, video_json, file_path = _resolve_intro_video_context(building_id)
    ext = file_path.suffix.lower()
    mime_type = VIDEO_MIME_TYPES.get(ext) or mimetypes.guess_type(str(file_path))[0] or "video/mp4"

    building_name = str(video_json.get("building_name") or record.get("name") or safe_id).strip()
    video_title = str(video_json.get("video_title") or building_name).strip()
    description = str(
        video_json.get("description")
        or f"Khám phá kiến trúc, lịch sử và những giá trị văn hóa của {building_name}"
    ).strip()

    return {
        "success": True,
        "exists": True,
        "building_id": safe_id,
        "building_name": building_name,
        "video": {
            "filename": file_path.name,
            "format": ext.lstrip("."),
            "mime_type": mime_type,
            "size": file_path.stat().st_size,
            "url": f"/api/buildings/{safe_id}/video/file",
            "title": video_title,
            "description": description,
            "source": _normalize_source(video_json.get("source")),
        },
    }


def get_building_video_file_descriptor(building_id: str) -> tuple[Path, str, str]:
    """
    API 2: Trả về đường dẫn tệp MP4 an toàn, tên tệp và MIME type (`video/mp4`).
    GET /api/buildings/{building_id}/video/file
    """
    _, _, _, file_path = _resolve_intro_video_context(building_id)
    ext = file_path.suffix.lower()
    mime_type = VIDEO_MIME_TYPES.get(ext, "video/mp4")
    return file_path, file_path.name, mime_type


def get_building_location_video_descriptor(building_id: str) -> tuple[Path, str, str]:
    """
    Trả về đường dẫn tệp video vị trí & tọa độ (`location.mp4`) an toàn theo `building_id`.
    Hỗ trợ tìm lần lượt trong `storage/videos/{video_directory}/` và `storage/video/{video_directory}/`.
    """
    safe_id, record = get_registered_building(building_id)
    configured_name = (
        str(record.get("location_video_filename") or DEFAULT_LOCATION_VIDEO_FILENAME).strip()
        or DEFAULT_LOCATION_VIDEO_FILENAME
    )

    safe_name = Path(configured_name).name
    if safe_name != configured_name or Path(safe_name).suffix.lower() not in ALLOWED_VIDEO_EXTENSIONS:
        raise ResourceNotFoundError("Tên tệp video vị trí trong cấu hình không hợp lệ.")

    for storage_root, building_dir in resolve_building_video_candidates(safe_id):
        if not storage_root.exists() or not storage_root.is_dir():
            continue
        candidate = building_dir / safe_name
        if candidate.is_file():
            safe_file = _ensure_safe_video_file(candidate, building_dir, storage_root)
            mime_type = VIDEO_MIME_TYPES.get(safe_file.suffix.lower(), "video/mp4")
            return safe_file, safe_file.name, mime_type

    raise ResourceNotFoundError(
        f"Hiện chưa có video vị trí và tọa độ cho công trình '{record.get('name') or safe_id}'."
    )
