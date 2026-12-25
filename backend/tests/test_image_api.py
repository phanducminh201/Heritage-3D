from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import create_app
from config import BuildingRecord, Config

SAMPLE_JPG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
SAMPLE_PNG_BYTES = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"


class DynamicBuildingImagesApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.images_root = Path(self.temp_dir.name) / "images"
        self.nld_dir = self.images_root / "nghenh-luong-dinh"
        for sub in ("featured", "overview", "interior", "details", "condition"):
            (self.nld_dir / sub).mkdir(parents=True, exist_ok=True)

        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_empty_gallery_returns_zero_images_and_four_categories(self) -> None:
        (self.nld_dir / "gallery.json").write_text(
            json.dumps(
                {
                    "building_id": "nghenh-luong-dinh",
                    "building_name": "Nghênh Lương Đình",
                    "featured": None,
                    "images": [],
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        with patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root):
            resp = self.client.get("/api/buildings/nghenh-luong-dinh/images")
            self.assertEqual(resp.status_code, 200)
            data = resp.get_json()
            self.assertTrue(data["success"])
            self.assertEqual(data["building_id"], "nghenh-luong-dinh")
            self.assertEqual(data["building_name"], "Nghênh Lương Đình")
            self.assertEqual(data["total"], 0)
            self.assertEqual(data["images"], [])
            self.assertEqual(len(data["categories"]), 4)

    def test_gallery_json_metadata_and_auto_discovery_and_file_serving(self) -> None:
        (self.nld_dir / "overview" / "overview-01.jpg").write_bytes(SAMPLE_JPG_BYTES)
        (self.nld_dir / "details" / "roof-ridge.png").write_bytes(SAMPLE_PNG_BYTES)
        (self.nld_dir / "featured" / "hero.jpg").write_bytes(SAMPLE_JPG_BYTES)

        (self.nld_dir / "gallery.json").write_text(
            json.dumps(
                {
                    "building_id": "nghenh-luong-dinh",
                    "building_name": "Nghênh Lương Đình",
                    "featured": {
                        "id": "feat-01",
                        "title": "Ảnh đại diện Nghênh Lương Đình",
                        "filename": "hero.jpg",
                        "description": "Góc nhìn chính diện",
                    },
                    "images": [
                        {
                            "id": "ov-01",
                            "category": "overview",
                            "title": "Toàn cảnh mặt trước",
                            "filename": "overview-01.jpg",
                            "description": "Góc nhìn tổng thể từ bờ sông Hương",
                            "order": 1,
                            "is_featured": False,
                        }
                    ],
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        with patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root):
            meta_resp = self.client.get("/api/buildings/nghenh-luong-dinh/images")
            self.assertEqual(meta_resp.status_code, 200)
            data = meta_resp.get_json()
            self.assertEqual(data["total"], 2)
            self.assertIsNotNone(data["featured"])
            self.assertEqual(data["featured"]["filename"], "hero.jpg")

            by_filename = {item["filename"]: item for item in data["images"]}
            self.assertIn("overview-01.jpg", by_filename)
            self.assertEqual(by_filename["overview-01.jpg"]["title"], "Toàn cảnh mặt trước")
            self.assertEqual(by_filename["overview-01.jpg"]["category"], "overview")

            # Ảnh bổ sung trong details/ chưa ghi vào gallery.json vẫn được tự động nhận diện
            self.assertIn("roof-ridge.png", by_filename)
            self.assertEqual(by_filename["roof-ridge.png"]["category"], "details")

            # API 2 trả đúng nội dung tệp ảnh không cần truyền query category
            img_resp = self.client.get("/api/buildings/nghenh-luong-dinh/images/overview-01.jpg")
            self.assertEqual(img_resp.status_code, 200)
            self.assertEqual(img_resp.mimetype, "image/jpeg")
            self.assertEqual(img_resp.data, SAMPLE_JPG_BYTES)

            png_resp = self.client.get("/api/buildings/nghenh-luong-dinh/images/roof-ridge.png")
            self.assertEqual(png_resp.status_code, 200)
            self.assertEqual(png_resp.mimetype, "image/png")
            self.assertEqual(png_resp.data, SAMPLE_PNG_BYTES)

    def test_multi_building_and_security_guards(self) -> None:
        chua_dir = self.images_root / "chua-thien-mu" / "overview"
        chua_dir.mkdir(parents=True, exist_ok=True)
        (chua_dir / "overview-01.jpg").write_bytes(SAMPLE_JPG_BYTES)

        secret = self.images_root.parent / "secret.jpg"
        secret.write_bytes(SAMPLE_JPG_BYTES)

        buildings: dict[str, BuildingRecord] = {
            "nghenh-luong-dinh": {
                "name": "Nghênh Lương Đình",
                "ifc_directory": "nghenh-luong-dinh",
                "ifc_filename": "",
                "images_directory": "nghenh-luong-dinh",
            },
            "chua-thien-mu": {
                "name": "Chùa Thiên Mụ",
                "ifc_directory": "chua-thien-mu",
                "ifc_filename": "",
                "images_directory": "chua-thien-mu",
            },
        }

        with (
            patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root),
            patch.object(Config, "BUILDINGS", buildings),
        ):
            ok_resp = self.client.get("/api/buildings/chua-thien-mu/images/overview-01.jpg")
            self.assertEqual(ok_resp.status_code, 200)
            self.assertEqual(ok_resp.data, SAMPLE_JPG_BYTES)

            not_found_building = self.client.get("/api/buildings/khong-ton-tai/images")
            self.assertEqual(not_found_building.status_code, 404)

            not_found_file = self.client.get("/api/buildings/chua-thien-mu/images/missing.jpg")
            self.assertEqual(not_found_file.status_code, 404)

            for bad_name in ("..%2Fsecret.jpg", "shell.py", ".hidden.jpg"):
                bad_resp = self.client.get(f"/api/buildings/chua-thien-mu/images/{bad_name}")
                self.assertIn(bad_resp.status_code, (400, 404))

    def test_replaced_image_updates_cache_buster_and_allows_parentheses_names(self) -> None:
        target_file = self.nld_dir / "details" / "chi-tiet (1).jpg"
        target_file.write_bytes(SAMPLE_JPG_BYTES)

        with patch.object(Config, "IMAGES_STORAGE_DIR", self.images_root):
            first_meta = self.client.get("/api/buildings/nghenh-luong-dinh/images")
            self.assertEqual(first_meta.status_code, 200)
            self.assertEqual(first_meta.headers.get("Cache-Control"), "no-store")
            first_items = first_meta.get_json()["images"]
            self.assertEqual(len(first_items), 1)
            first_url = first_items[0]["url"]
            self.assertIn("&v=", first_url)

            # Thay bằng ảnh mới có kích thước khác cùng tên file
            new_bytes = SAMPLE_JPG_BYTES + b"\x00\x01\x02\x03"
            target_file.write_bytes(new_bytes)

            second_meta = self.client.get("/api/buildings/nghenh-luong-dinh/images")
            self.assertEqual(second_meta.status_code, 200)
            second_url = second_meta.get_json()["images"][0]["url"]
            self.assertNotEqual(first_url, second_url)

            file_resp = self.client.get(second_url)
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.headers.get("Cache-Control"), "no-cache")
            self.assertEqual(file_resp.data, new_bytes)


if __name__ == "__main__":
    unittest.main()
