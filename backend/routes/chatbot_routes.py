from __future__ import annotations

from flask import Blueprint, jsonify, request

from services.chatbot_service import ChatbotServiceError, generate_chatbot_reply

chatbot_bp = Blueprint("chatbot", __name__, url_prefix="/api/chatbot")


@chatbot_bp.route("/chat", methods=["POST"])
def chat_with_assistant():
    """
    Proxy an toàn từ Frontend sang Chatbot API bên ngoài.
    POST /api/chatbot/chat
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return (
            jsonify(
                {
                    "success": False,
                    "error": "Dữ liệu yêu cầu phải ở định dạng JSON hợp lệ.",
                }
            ),
            400,
        )

    try:
        result = generate_chatbot_reply(
            raw_message=payload.get("message"),
            session_id=payload.get("session_id"),
            raw_history=payload.get("history"),
            context=payload.get("context"),
        )
        return jsonify(result), 200
    except ChatbotServiceError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "error": exc.message,
                }
            ),
            exc.status_code,
        )
