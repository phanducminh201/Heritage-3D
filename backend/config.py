from __future__ import annotations

import os
from pathlib import Path
from typing import TypedDict

BASE_DIR = Path(__file__).resolve().parent
STORAGE_DIR = BASE_DIR / "storage"
IFC_STORAGE_DIR = STORAGE_DIR / "ifc"
IMAGES_STORAGE_DIR = STORAGE_DIR / "images"
VIDEO_STORAGE_DIR = STORAGE_DIR / "video"
VIDEOS_STORAGE_DIR = STORAGE_DIR / "videos"


def _parse_local_env_file(env_path: Path) -> dict[str, str]:
    """Đọc các cặp KEY=VALUE từ file `.env` cục bộ (không cần cài thêm thư viện ngoài)."""
    parsed: dict[str, str] = {}
    if not env_path.is_file():
        return parsed
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
                value = value[1:-1]
            if key:
                parsed[key] = value
    except OSError:
        return parsed
    return parsed


def _load_local_env_file(env_path: Path) -> None:
    """Nạp các biến môi trường cục bộ từ `backend/.env` lúc khởi động."""
    for key, value in _parse_local_env_file(env_path).items():
        if key not in os.environ:
            os.environ[key] = value


def get_chatbot_settings() -> dict[str, str | int]:
    """
    Đọc cấu hình Chatbot mới nhất từ `backend/.env` (ưu tiên giá trị trong file `.env`
    để khi người dùng sửa khóa/URL/model sẽ có hiệu lực ngay mà không bị kẹt biến cũ của reloader).
    """
    file_env = _parse_local_env_file(BASE_DIR / ".env")

    def _read(name: str, default: str = "") -> str:
        val = file_env.get(name)
        if val is not None and val.strip():
            return val.strip()
        return os.getenv(name, default).strip()

    raw_timeout = _read("CHATBOT_TIMEOUT_SECONDS", "30")
    try:
        timeout_seconds = max(5, int(raw_timeout))
    except ValueError:
        timeout_seconds = 30

    return {
        "api_key": _read("CHATBOT_API_KEY", ""),
        "api_url": _read("CHATBOT_API_URL", "https://apihub.agnes-ai.com/v1/chat/completions"),
        "model": _read("CHATBOT_MODEL", "agnes-2.5-flash"),
        "timeout_seconds": timeout_seconds,
    }


_load_local_env_file(BASE_DIR / ".env")


class BuildingRecord(TypedDict, total=False):
    """Cấu trúc đăng ký dữ liệu tập trung cho từng công trình."""

    name: str
    ifc_directory: str
    ifc_filename: str
    images_directory: str
    video_directory: str
    video_filename: str
    location_video_filename: str


class Config:
    """Cấu hình trung tâm cho Backend quản lý dữ liệu di sản (giai đoạn local dev)."""

    HOST: str = os.getenv("FLASK_HOST", "127.0.0.1")
    PORT: int = int(os.getenv("FLASK_PORT", "5000"))
    DEBUG: bool = os.getenv("FLASK_DEBUG", "true").lower() == "true"

    # Thư mục lưu trữ gốc (tuyệt đối không ghép trực tiếp đường dẫn tùy ý từ client)
    STORAGE_DIR: Path = STORAGE_DIR
    IFC_STORAGE_DIR: Path = IFC_STORAGE_DIR
    IMAGES_STORAGE_DIR: Path = IMAGES_STORAGE_DIR
    VIDEO_STORAGE_DIR: Path = VIDEO_STORAGE_DIR
    VIDEOS_STORAGE_DIR: Path = VIDEOS_STORAGE_DIR

    # Danh mục đăng ký công trình tập trung theo building_id (slug: chữ thường, không dấu, gạch ngang).
    # Khi bổ sung công trình mới (ví dụ: "chua-thien-mu"), chỉ cần thêm một mục mới tại đây
    # và đặt dữ liệu tương ứng trong storage/ifc/<ifc_directory>/ và storage/images/<images_directory>/.
    BUILDINGS: dict[str, BuildingRecord] = {
        "nghenh-luong-dinh": {
            "name": "Nghênh Lương Đình",
            "ifc_directory": "nghenh-luong-dinh",
            # Để rỗng ("") nếu muốn tự động nhận diện file .ifc trong thư mục công trình;
            # hoặc đặt tên cố định (ví dụ "model.ifc") qua biến môi trường / trực tiếp tại đây.
            "ifc_filename": os.getenv(
                "NGHENH_LUONG_DINH_IFC_FILENAME",
                os.getenv("DEFAULT_IFC_FILENAME", ""),
            ).strip(),
            "images_directory": "nghenh-luong-dinh",
            "video_directory": "nghenh-luong-dinh",
            "video_filename": os.getenv("NGHENH_LUONG_DINH_VIDEO_FILENAME", "").strip(),
            "location_video_filename": os.getenv(
                "NGHENH_LUONG_DINH_LOCATION_VIDEO_FILENAME",
                "location.mp4",
            ).strip(),
        },
    }

    # Cấu hình Chatbot API (khóa bí mật được giữ ở Backend/.env, không lộ ra Frontend)
    CHATBOT_API_KEY: str = os.getenv("CHATBOT_API_KEY", "").strip()
    CHATBOT_API_URL: str = os.getenv(
        "CHATBOT_API_URL",
        "https://apihub.agnes-ai.com/v1/chat/completions",
    ).strip()
    CHATBOT_MODEL: str = os.getenv("CHATBOT_MODEL", "agnes-2.5-flash").strip()
    CHATBOT_TIMEOUT_SECONDS: int = int(os.getenv("CHATBOT_TIMEOUT_SECONDS", "30"))

    # Danh sách origin được phép gọi API từ Frontend (Vite dev/preview)
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if origin.strip()
    ]
