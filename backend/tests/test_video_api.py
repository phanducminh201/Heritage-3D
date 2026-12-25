from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import create_app
from config import BuildingRecord, Config

SAMPLE_MP4_BYTES = (
    b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom"
    b"\x00\x00\x00\x08free0123456789abcdef"
)


class DynamicBuildingVideoApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.video_root = Path(self.temp_dir.name) / "video"
        self.videos_root = Path(self.temp_dir.name) / "videos"
        self.nld_dir = self.video_root / "nghenh-luong-dinh"
        self.nld_videos_dir = self.videos_root / "nghenh-luong-dinh"
        self.nld_dir.mkdir(parents=True, exist_ok=True)
        self.nld_videos_dir.mkdir(parents=True, exist_ok=True)

        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_video_metadata_and_range_streaming_for_nghenh_luong_dinh(self) -> None:
        (self.nld_dir / "gioi-thieu.mp4").write_bytes(SAMPLE_MP4_BYTES)
        (self.nld_dir / "video.json").write_text(
            json.dumps(
                {
                    "building_id": "nghenh-luong-dinh",
                    "building_name": "Nghênh Lương Đình",
                    "filename": "",
                    "video_title": "Nghênh Lương Đình",
                    "description": "Khám phá kiến trúc, lịch sử và những giá trị văn hóa của Nghênh Lương Đình",
                    "source": {
                        "original_title": "Nghênh Lương Đình bên dòng sông Hương",
                        "author": "Trung tâm Bảo tồn Di tích Cố đô Huế",
                        "platform": "YouTube",
                        "url": "https://example.com/nghenh-luong-dinh",
                    },
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            meta_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video")
            self.assertEqual(meta_resp.status_code, 200)
            payload = meta_resp.get_json()
            self.assertTrue(payload["success"])
            self.assertTrue(payload["exists"])
            self.assertEqual(payload["building_id"], "nghenh-luong-dinh")
            self.assertEqual(payload["video"]["filename"], "gioi-thieu.mp4")
            self.assertEqual(payload["video"]["mime_type"], "video/mp4")
            self.assertEqual(payload["video"]["url"], "/api/buildings/nghenh-luong-dinh/video/file")
            self.assertEqual(
                payload["video"]["source"]["author"],
                "Trung tâm Bảo tồn Di tích Cố đô Huế",
            )

            file_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/file")
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.mimetype, "video/mp4")
            self.assertEqual(file_resp.headers.get("Accept-Ranges"), "bytes")
            self.assertEqual(file_resp.data, SAMPLE_MP4_BYTES)

            # Kiểm tra HTTP Range Request (206 Partial Content) phục vụ tua video
            range_resp = self.client.get(
                "/api/buildings/nghenh-luong-dinh/video/file",
                headers={"Range": "bytes=0-15"},
            )
            self.assertEqual(range_resp.status_code, 206)
            self.assertEqual(range_resp.mimetype, "video/mp4")
            self.assertEqual(range_resp.data, SAMPLE_MP4_BYTES[:16])

    def test_missing_video_and_unknown_building_return_404(self) -> None:
        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            missing_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video")
            self.assertEqual(missing_resp.status_code, 404)

            unknown_resp = self.client.get("/api/buildings/khong-ton-tai/video")
            self.assertEqual(unknown_resp.status_code, 404)

            bad_resp = self.client.get("/api/buildings/..%2Fsecret/video/file")
            self.assertIn(bad_resp.status_code, (400, 404))

    def test_multi_building_video_routing(self) -> None:
        chua_dir = self.video_root / "chua-thien-mu"
        chua_dir.mkdir(parents=True, exist_ok=True)
        (chua_dir / "intro.mp4").write_bytes(SAMPLE_MP4_BYTES)

        buildings: dict[str, BuildingRecord] = {
            "chua-thien-mu": {
                "name": "Chùa Thiên Mụ",
                "ifc_directory": "chua-thien-mu",
                "ifc_filename": "",
                "images_directory": "chua-thien-mu",
                "video_directory": "chua-thien-mu",
                "video_filename": "",
            }
        }

        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
            patch.object(Config, "BUILDINGS", buildings),
        ):
            resp = self.client.get("/api/buildings/chua-thien-mu/video")
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.get_json()["video"]["filename"], "intro.mp4")

    def test_intro_video_and_location_video_coexist_in_storage_videos_dir(self) -> None:
        intro_bytes = SAMPLE_MP4_BYTES + b"INTRO"
        location_bytes = SAMPLE_MP4_BYTES + b"LOCATION"
        (self.nld_videos_dir / "introduction.mp4").write_bytes(intro_bytes)
        (self.nld_videos_dir / "location.mp4").write_bytes(location_bytes)
        (self.nld_videos_dir / "video.json").write_text(
            json.dumps(
                {
                    "building_id": "nghenh-luong-dinh",
                    "building_name": "Nghênh Lương Đình",
                    "filename": "",
                    "video_title": "Nghênh Lương Đình",
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            meta_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video")
            self.assertEqual(meta_resp.status_code, 200)
            payload = meta_resp.get_json()
            self.assertEqual(payload["video"]["filename"], "introduction.mp4")

            intro_file_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/file")
            self.assertEqual(intro_file_resp.status_code, 200)
            self.assertEqual(intro_file_resp.data, intro_bytes)

            loc_file_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/location")
            self.assertEqual(loc_file_resp.status_code, 200)
            self.assertEqual(loc_file_resp.data, location_bytes)

    def test_location_video_streaming_and_range_requests(self) -> None:
        (self.nld_videos_dir / "location.mp4").write_bytes(SAMPLE_MP4_BYTES)

        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            file_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/location")
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.mimetype, "video/mp4")
            self.assertEqual(file_resp.headers.get("Accept-Ranges"), "bytes")
            self.assertEqual(file_resp.data, SAMPLE_MP4_BYTES)

            range_resp = self.client.get(
                "/api/buildings/nghenh-luong-dinh/video/location",
                headers={"Range": "bytes=0-15"},
            )
            self.assertEqual(range_resp.status_code, 206)
            self.assertEqual(range_resp.mimetype, "video/mp4")
            self.assertEqual(range_resp.data, SAMPLE_MP4_BYTES[:16])

    def test_location_video_fallback_does_not_hijack_main_intro_video(self) -> None:
        (self.nld_dir / "location.mp4").write_bytes(SAMPLE_MP4_BYTES)

        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            # location.mp4 đặt trong storage/video vẫn được phục vụ qua /video/location
            loc_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/location")
            self.assertEqual(loc_resp.status_code, 200)
            self.assertEqual(loc_resp.mimetype, "video/mp4")

            # Nhưng không bị nhận nhầm thành video giới thiệu chính ở /video
            intro_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video")
            self.assertEqual(intro_resp.status_code, 404)

    def test_missing_location_video_and_unknown_building_return_404(self) -> None:
        with (
            patch.object(Config, "VIDEO_STORAGE_DIR", self.video_root),
            patch.object(Config, "VIDEOS_STORAGE_DIR", self.videos_root),
        ):
            missing_resp = self.client.get("/api/buildings/nghenh-luong-dinh/video/location")
            self.assertEqual(missing_resp.status_code, 404)

            unknown_resp = self.client.get("/api/buildings/khong-ton-tai/video/location")
            self.assertEqual(unknown_resp.status_code, 404)

            bad_resp = self.client.get("/api/buildings/..%2Fsecret/video/location")
            self.assertIn(bad_resp.status_code, (400, 404))


if __name__ == "__main__":
    unittest.main()
