from __future__ import annotations

from flask import Blueprint, jsonify, request, send_file

from services.building_registry import BuildingServiceError
from services.image_service import (
    get_building_image_file_descriptor,
    get_building_images_metadata,
)

image_bp = Blueprint("images", __name__, url_prefix="/api/buildings")


@image_bp.route("/<string:building_id>/images", methods=["GET"])
def list_building_images(building_id: str):
    """
    API 1: Lấy metadata và danh sách hình ảnh theo tham số động `building_id`.
    GET /api/buildings/{building_id}/images
    """
    try:
        payload = get_building_images_metadata(building_id)
        response = jsonify(payload)
        response.headers["Cache-Control"] = "no-store"
        return response, 200
    except BuildingServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "building_id": building_id,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )


@image_bp.route("/<string:building_id>/images/<string:filename>", methods=["GET"])
def get_building_image_file(building_id: str, filename: str):
    """
    API 2: Lấy nội dung một hình ảnh của công trình theo `building_id` và `filename`.
    GET /api/buildings/{building_id}/images/{filename}
    Hỗ trợ tham số truy vấn tùy chọn `?category=overview|interior|details|condition|featured`.
    """
    try:
        category_hint = request.args.get("category")
        file_path, mime_type = get_building_image_file_descriptor(
            building_id=building_id,
            filename=filename,
            category_hint=category_hint,
        )
        response = send_file(
            file_path,
            mimetype=mime_type,
            as_attachment=False,
            conditional=True,
            max_age=0,
        )
        response.headers["Cache-Control"] = "no-cache"
        return response
    except BuildingServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "building_id": building_id,
                    "filename": filename,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )
