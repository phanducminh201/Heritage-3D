from __future__ import annotations

from flask import Blueprint, jsonify, send_file

from services.building_registry import BuildingServiceError
from services.ifc_service import (
    get_ifc_file_descriptor,
    get_ifc_metadata,
)

ifc_bp = Blueprint("ifc", __name__, url_prefix="/api/buildings")


@ifc_bp.route("/<string:building_id>/ifc", methods=["GET"])
def get_building_ifc_info(building_id: str):
    """
    API 1: Lấy thông tin mô hình IFC theo tham số động `building_id`.
    GET /api/buildings/{building_id}/ifc
    """
    try:
        payload = get_ifc_metadata(building_id)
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


@ifc_bp.route("/<string:building_id>/ifc/file", methods=["GET"])
def get_building_ifc_file(building_id: str):
    """
    API 2: Cung cấp dữ liệu file IFC theo tham số động `building_id`.
    GET /api/buildings/{building_id}/ifc/file

    Sử dụng `send_file(..., conditional=True)` để hỗ trợ streaming file dung lượng lớn
    và HTTP Range Requests (`Accept-Ranges: bytes`, `206 Partial Content`).
    """
    try:
        file_path, filename, _ = get_ifc_file_descriptor(building_id)
        response = send_file(
            file_path,
            mimetype="application/octet-stream",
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
