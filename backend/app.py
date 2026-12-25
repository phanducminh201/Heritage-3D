from __future__ import annotations

from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from routes.chatbot_routes import chatbot_bp
from routes.ifc_routes import ifc_bp
from routes.image_routes import image_bp
from routes.video_routes import video_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.json.ensure_ascii = False

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        expose_headers=[
            "Content-Length",
            "Content-Range",
            "Accept-Ranges",
            "Content-Disposition",
        ],
    )

    app.register_blueprint(ifc_bp)
    app.register_blueprint(image_bp)
    app.register_blueprint(video_bp)
    app.register_blueprint(chatbot_bp)

    @app.errorhandler(404)
    def handle_not_found(_error):
        return (
            jsonify(
                {
                    "success": False,
                    "error": "Không tìm thấy đường dẫn API được yêu cầu.",
                }
            ),
            404,
        )

    @app.errorhandler(500)
    def handle_internal_error(_error):
        return (
            jsonify(
                {
                    "success": False,
                    "error": "Đã xảy ra lỗi nội bộ trên máy chủ Backend.",
                }
            ),
            500,
        )

    return app


app = create_app()

if __name__ == "__main__":
    app.run(
        host=Config.HOST,
        port=Config.PORT,
        debug=Config.DEBUG,
        threaded=True,
    )
