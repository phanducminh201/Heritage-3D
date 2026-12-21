from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import create_app
from config import BuildingRecord, Config
from services.building_registry import (
    BuildingNotFoundError,
    InvalidBuildingIdError,
    resolve_building_images_dir,
)

SAMPLE_IFC_CONTENT = (
    b"ISO-10303-21;\n"
    b"HEADER;\n"
    b"FILE_SCHEMA(('IFC4'));\n"
    b"ENDSEC;\n"
    b"DATA;\n"
    b"ENDSEC;\n"
    b"END-ISO-10303-21;\n"
)


class DynamicBuildingIfcApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.storage_root = Path(self.temp_dir.name)
        self.ifc_root = self.storage_root / "ifc"
        self.images_root = self.storage_root / "images"
        self.ifc_root.mkdir(parents=True, exist_ok=True)
        self.images_root.mkdir(parents=True, exist_ok=True)

        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_nghenh_luong_dinh_ifc_metadata_and_file_per_building_dir(self) -> None:
        building_dir = self.ifc_root / "nghenh-luong-dinh"
        building_dir.mkdir(parents=True, exist_ok=True)
        model_file = building_dir / "model.ifc"
        model_file.write_bytes(SAMPLE_IFC_CONTENT)

        buildings: dict[str, BuildingRecord] = {
            "nghenh-luong-dinh": {
                "name": "Nghênh Lương Đình",
                "ifc_directory": "nghenh-luong-dinh",
                "ifc_filename": "model.ifc",
                "images_directory": "nghenh-luong-dinh",
            }
        }

        with (
            patch.object(Config, "IFC_STORAGE_DIR", self.ifc_root),
            patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root),
            patch.object(Config, "BUILDINGS", buildings),
        ):
            meta_resp = self.client.get("/api/buildings/nghenh-luong-dinh/ifc")
            self.assertEqual(meta_resp.status_code, 200)
            payload = meta_resp.get_json()
            self.assertTrue(payload["success"])
            self.assertTrue(payload["exists"])
            self.assertEqual(payload["building_id"], "nghenh-luong-dinh")
            self.assertEqual(payload["building_name"], "Nghênh Lương Đình")
            self.assertEqual(payload["model"]["filename"], "model.ifc")
            self.assertEqual(payload["model"]["format"], "ifc")
            self.assertEqual(payload["model"]["url"], "/api/buildings/nghenh-luong-dinh/ifc/file")
            self.assertEqual(payload["model"]["size"], len(SAMPLE_IFC_CONTENT))

            file_resp = self.client.get("/api/buildings/nghenh-luong-dinh/ifc/file")
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.headers.get("Accept-Ranges"), "bytes")
            self.assertEqual(file_resp.data, SAMPLE_IFC_CONTENT)

            # Kiểm tra hỗ trợ HTTP Range Request (206 Partial Content)
            range_resp = self.client.get(
                "/api/buildings/nghenh-luong-dinh/ifc/file",
                headers={"Range": "bytes=0-13"},
            )
            self.assertEqual(range_resp.status_code, 206)
            self.assertEqual(range_resp.data, SAMPLE_IFC_CONTENT[:14])

    def test_multi_building_dynamic_routing_without_extra_routes(self) -> None:
        (self.ifc_root / "nghenh-luong-dinh").mkdir(parents=True, exist_ok=True)
        (self.ifc_root / "nghenh-luong-dinh" / "nld.ifc").write_bytes(SAMPLE_IFC_CONTENT)

        second_content = SAMPLE_IFC_CONTENT + b"/* chua-thien-mu */\n"
        (self.ifc_root / "chua-thien-mu").mkdir(parents=True, exist_ok=True)
        (self.ifc_root / "chua-thien-mu" / "thienmu.ifc").write_bytes(second_content)

        buildings: dict[str, BuildingRecord] = {
            "nghenh-luong-dinh": {
                "name": "Nghênh Lương Đình",
                "ifc_directory": "nghenh-luong-dinh",
                "ifc_filename": "nld.ifc",
                "images_directory": "nghenh-luong-dinh",
            },
            "chua-thien-mu": {
                "name": "Chùa Thiên Mụ",
                "ifc_directory": "chua-thien-mu",
                "ifc_filename": "thienmu.ifc",
                "images_directory": "chua-thien-mu",
            },
        }

        with (
            patch.object(Config, "IFC_STORAGE_DIR", self.ifc_root),
            patch.object(Config, "BUILDINGS", buildings),
        ):
            resp = self.client.get("/api/buildings/chua-thien-mu/ifc")
            self.assertEqual(resp.status_code, 200)
            data = resp.get_json()
            self.assertEqual(data["building_id"], "chua-thien-mu")
            self.assertEqual(data["building_name"], "Chùa Thiên Mụ")
            self.assertEqual(data["model"]["filename"], "thienmu.ifc")
            self.assertEqual(data["model"]["url"], "/api/buildings/chua-thien-mu/ifc/file")

            file_resp = self.client.get("/api/buildings/chua-thien-mu/ifc/file")
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.data, second_content)

    def test_unknown_and_legacy_building_ids_return_404(self) -> None:
        with patch.object(Config, "IFC_STORAGE_DIR", self.ifc_root):
            for unknown_id in ("cong-trinh-mau-01", "khong-ton-tai", "chua-dang-ky"):
                meta_resp = self.client.get(f"/api/buildings/{unknown_id}/ifc")
                self.assertEqual(meta_resp.status_code, 404)
                self.assertFalse(meta_resp.get_json()["success"])

                file_resp = self.client.get(f"/api/buildings/{unknown_id}/ifc/file")
                self.assertEqual(file_resp.status_code, 404)

    def test_path_traversal_and_invalid_slug_are_blocked(self) -> None:
        secret_file = self.storage_root / "secret.ifc"
        secret_file.write_bytes(SAMPLE_IFC_CONTENT)

        with patch.object(Config, "IFC_STORAGE_DIR", self.ifc_root):
            for malicious_id in ("..%2Fsecret", "UPPER-CASE", "nghenh_luong_dinh", "a..b"):
                resp = self.client.get(f"/api/buildings/{malicious_id}/ifc/file")
                self.assertIn(resp.status_code, (400, 404))

    def test_images_directory_resolution_matches_building_registry(self) -> None:
        with patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root):
            resolved = resolve_building_images_dir("nghenh-luong-dinh")
            self.assertEqual(resolved, (self.images_root / "nghenh-luong-dinh").resolve())

            with self.assertRaises(BuildingNotFoundError):
                resolve_building_images_dir("khong-ton-tai")

            with self.assertRaises(InvalidBuildingIdError):
                resolve_building_images_dir("../images")


if __name__ == "__main__":
    unittest.main()
