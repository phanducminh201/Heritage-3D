from __future__ import annotations

from flask import Blueprint, jsonify, send_file

from services.building_registry import BuildingServiceError
from services.video_service import (
    get_building_location_video_descriptor,
    get_building_video_file_descriptor,
    get_building_video_metadata,
)

video_bp = Blueprint("video", __name__, url_prefix="/api/buildings")


@video_bp.route("/<string:building_id>/video", methods=["GET"])
def get_building_video_info(building_id: str):
    """
    API 1: Lấy metadata và thông tin nguồn video của công trình theo `building_id`.
    GET /api/buildings/{building_id}/video
    """
    try:
        payload = get_building_video_metadata(building_id)
        return jsonify(payload), 200
    except BuildingServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "exists": False,
                    "building_id": building_id,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )


@video_bp.route("/<string:building_id>/video/file", methods=["GET"])
def stream_building_video_file(building_id: str):
    """
    API 2: Phát trực tiếp tệp video MP4 theo `building_id`.
    GET /api/buildings/{building_id}/video/file

    Sử dụng `send_file(..., conditional=True)` để hỗ trợ HTTP Range Requests
    (`Accept-Ranges: bytes`, `206 Partial Content`), cho phép trình duyệt phát
    ngay và tua mượt mà không cần tải toàn bộ tệp trước.
    """
    try:
        file_path, filename, mime_type = get_building_video_file_descriptor(building_id)
        response = send_file(
            file_path,
            mimetype=mime_type,
            as_attachment=False,
            download_name=filename,
            conditional=True,
            max_age=3600,
        )
        response.headers["Accept-Ranges"] = "bytes"
        return response
    except BuildingServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "exists": False,
                    "building_id": building_id,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )


@video_bp.route("/<string:building_id>/video/location", methods=["GET"])
def stream_building_location_video(building_id: str):
    """
    API 3: Phát trực tiếp video vị trí & tọa độ (location.mp4) theo `building_id`.
    GET /api/buildings/{building_id}/video/location

    Hỗ trợ MIME `video/mp4` và HTTP Range Requests (`conditional=True`).
    """
    try:
        file_path, filename, mime_type = get_building_location_video_descriptor(building_id)
        response = send_file(
            file_path,
            mimetype=mime_type,
            as_attachment=False,
            download_name=filename,
            conditional=True,
            max_age=3600,
        )
        response.headers["Accept-Ranges"] = "bytes"
        return response
    except BuildingServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "exists": False,
                    "building_id": building_id,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )
