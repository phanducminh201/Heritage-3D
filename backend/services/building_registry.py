from __future__ import annotations

import re
from pathlib import Path

from config import BuildingRecord, Config

# Chuẩn slug building_id: chữ thường không dấu, số, phân cách bằng dấu gạch ngang
BUILDING_ID_SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class BuildingServiceError(Exception):
    """Lỗi nghiệp vụ chuẩn có mã HTTP status đi kèm."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class InvalidBuildingIdError(BuildingServiceError):
    def __init__(self, building_id: str) -> None:
        super().__init__(
            f"Mã công trình không hợp lệ: '{building_id}'. Chỉ chấp nhận slug chữ thường không dấu và dấu gạch ngang.",
            status_code=400,
        )


class BuildingNotFoundError(BuildingServiceError):
    def __init__(self, building_id: str) -> None:
        super().__init__(
            f"Không tìm thấy công trình với mã '{building_id}'.",
            status_code=404,
        )


class ResourceNotFoundError(BuildingServiceError):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=404)


def validate_building_id(building_id: str) -> str:
    """Kiểm tra định dạng slug của building_id, chặn mọi ký tự đường dẫn."""
    cleaned = building_id.strip()
    if not cleaned or len(cleaned) > 100 or not BUILDING_ID_SLUG_PATTERN.match(cleaned):
        raise InvalidBuildingIdError(building_id)
    return cleaned


def get_registered_building(building_id: str) -> tuple[str, BuildingRecord]:
    """Tra cứu công trình đã đăng ký theo building_id; trả 404 nếu không tồn tại."""
    safe_id = validate_building_id(building_id)
    record = Config.BUILDINGS.get(safe_id)
    if record is None:
        raise BuildingNotFoundError(safe_id)
    return safe_id, record


def resolve_safe_subdir(base_dir: Path, subdir_name: str) -> Path:
    """
    Giải quyết đường dẫn thư mục con an toàn bên trong `base_dir`.
    Chặn hoàn toàn path traversal kể cả khi cấu hình có ký tự không hợp lệ.
    """
    cleaned = subdir_name.strip()
    if not cleaned or Path(cleaned).name != cleaned or not BUILDING_ID_SLUG_PATTERN.match(cleaned):
        raise ResourceNotFoundError("Cấu hình thư mục lưu trữ công trình không hợp lệ.")

    resolved_base = base_dir.resolve()
    resolved_target = (base_dir / cleaned).resolve()
    if resolved_target.parent != resolved_base:
        raise ResourceNotFoundError("Đường dẫn thư mục công trình nằm ngoài phạm vi cho phép.")

    return resolved_target


def resolve_building_images_dir(building_id: str) -> Path:
    """
    Xác định thư mục ảnh an toàn của công trình theo `building_id`.
    Dùng chung cho các API hình ảnh theo cùng chuẩn `/api/buildings/{building_id}/images`.
    """
    safe_id, record = get_registered_building(building_id)
    return resolve_safe_subdir(Config.IMAGES_STORAGE_DIR, record.get("images_directory") or safe_id)


def resolve_building_video_dir(building_id: str) -> Path:
    """
    Xác định thư mục video an toàn của công trình theo `building_id`.
    Dùng chung cho các API video theo cùng chuẩn `/api/buildings/{building_id}/video`.
    """
    safe_id, record = get_registered_building(building_id)
    return resolve_safe_subdir(Config.VIDEO_STORAGE_DIR, record.get("video_directory") or safe_id)
