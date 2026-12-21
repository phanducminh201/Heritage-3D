from __future__ import annotations

from pathlib import Path
from typing import Any

from config import Config
from services.building_registry import (
    BuildingServiceError,
    ResourceNotFoundError,
    get_registered_building,
    resolve_safe_subdir,
)

# Giữ tên alias tương thích ngược nếu module khác import IfcServiceError
IfcServiceError = BuildingServiceError


def _ensure_safe_ifc_file(candidate: Path, allowed_dir: Path) -> Path:
    """Đảm bảo tệp IFC luôn nằm trực tiếp bên trong thư mục được phép và hợp lệ."""
    resolved_dir = allowed_dir.resolve()
    resolved_storage_root = Config.IFC_STORAGE_DIR.resolve()
    resolved_candidate = candidate.resolve()

    if resolved_candidate.parent != resolved_dir:
        raise ResourceNotFoundError("Đường dẫn tệp IFC không hợp lệ.")
    if resolved_candidate != resolved_storage_root and not resolved_candidate.is_relative_to(
        resolved_storage_root
    ):
        raise ResourceNotFoundError("Tệp IFC nằm ngoài thư mục lưu trữ cho phép.")
    if resolved_candidate.suffix.lower() != ".ifc":
        raise ResourceNotFoundError("Tệp lưu trữ không đúng định dạng .ifc.")
    if not resolved_candidate.is_file():
        raise ResourceNotFoundError("Không tìm thấy tệp mô hình IFC trên máy chủ.")
    if resolved_candidate.stat().st_size <= 0:
        raise ResourceNotFoundError("Tệp mô hình IFC hiện đang trống (0 byte).")

    return resolved_candidate


def _find_ifc_in_directory(target_dir: Path, configured_filename: str) -> Path | None:
    """Tìm tệp IFC hợp lệ trực tiếp trong `target_dir`."""
    if not target_dir.exists() or not target_dir.is_dir():
        return None

    if configured_filename:
        safe_name = Path(configured_filename).name
        if safe_name != configured_filename:
            raise ResourceNotFoundError("Tên tệp IFC trong cấu hình không hợp lệ.")
        candidate = target_dir / safe_name
        if candidate.is_file():
            return _ensure_safe_ifc_file(candidate, target_dir)
        return None

    ifc_candidates = sorted(
        (
            entry
            for entry in target_dir.iterdir()
            if entry.is_file() and entry.suffix.lower() == ".ifc"
        ),
        key=lambda p: p.name.lower(),
    )
    if not ifc_candidates:
        return None

    return _ensure_safe_ifc_file(ifc_candidates[0], target_dir)


def resolve_ifc_file_path(building_id: str) -> tuple[str, str, Path]:
    """
    Xác định đường dẫn tuyệt đối an toàn của file IFC tương ứng với `building_id`.
    1. Tra cứu công trình trong `Config.BUILDINGS` (trả 404 nếu chưa đăng ký).
    2. Ưu tiên tìm trong thư mục riêng của công trình: `storage/ifc/<ifc_directory>/`.
    3. Hỗ trợ tương thích ngược khi dự án hiện mới có 1 tệp IFC đặt trực tiếp trong `storage/ifc/`.
    """
    safe_id, record = get_registered_building(building_id)
    storage_root = Config.IFC_STORAGE_DIR

    if not storage_root.exists() or not storage_root.is_dir():
        raise ResourceNotFoundError(
            "Thư mục lưu trữ tệp IFC (storage/ifc) chưa tồn tại trên máy chủ."
        )

    configured_filename = record["ifc_filename"].strip()
    building_ifc_dir = resolve_safe_subdir(storage_root, record["ifc_directory"])

    # Ưu tiên 1: Thư mục riêng theo từng công trình `storage/ifc/<ifc_directory>/`
    resolved_file = _find_ifc_in_directory(building_ifc_dir, configured_filename)
    if resolved_file is not None:
        return safe_id, record["name"], resolved_file

    # Ưu tiên 2 (tương thích ngược): Nếu file được đặt trực tiếp trong `storage/ifc/`
    # Chỉ áp dụng khi có tên file cụ thể hoặc khi hệ thống hiện chỉ đăng ký 1 công trình duy nhất.
    if configured_filename or len(Config.BUILDINGS) == 1:
        fallback_file = _find_ifc_in_directory(storage_root, configured_filename)
        if fallback_file is not None:
            return safe_id, record["name"], fallback_file

    raise ResourceNotFoundError(
        f"Không tìm thấy tệp mô hình IFC cho công trình '{record['name']}' ({safe_id})."
    )


def get_ifc_metadata(building_id: str) -> dict[str, Any]:
    """Lấy thông tin metadata của file IFC theo `building_id` (API 1)."""
    safe_id, building_name, file_path = resolve_ifc_file_path(building_id)
    file_size = file_path.stat().st_size

    return {
        "success": True,
        "exists": True,
        "building_id": safe_id,
        "building_name": building_name,
        "model": {
            "filename": file_path.name,
            "format": "ifc",
            "url": f"/api/buildings/{safe_id}/ifc/file",
            "size": file_size,
        },
    }


def get_ifc_file_descriptor(building_id: str) -> tuple[Path, str, int]:
    """Trả về đường dẫn an toàn, tên tệp và dung lượng file IFC (API 2)."""
    _, _, file_path = resolve_ifc_file_path(building_id)
    return file_path, file_path.name, file_path.stat().st_size
