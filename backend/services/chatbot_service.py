from __future__ import annotations

import json
import re
import socket
import urllib.error
import urllib.request
from typing import Any

from config import get_chatbot_settings

MAX_USER_MESSAGE_LENGTH = 2000
MAX_HISTORY_MESSAGES = 12
SECRET_REDACT_PATTERN = re.compile(r"sk-[A-Za-z0-9_\-]{6,}")

BASE_SYSTEM_PROMPT = (
    "Bạn là Assistant — Trợ lý Di sản của website Bảo tàng Di sản Số – Di sản Kiến trúc. "
    "Nhiệm vụ của bạn là hỗ trợ người dùng tìm hiểu về lịch sử, kiến trúc, văn hóa và "
    "giá trị bảo tồn của các công trình di sản Việt Nam, đặc biệt là các di tích Cố đô Huế "
    "như Nghênh Lương Đình. Hãy trả lời bằng tiếng Việt trang nhã, rõ ràng, dễ hiểu, có thể "
    "sử dụng định dạng Markdown cơ bản khi hữu ích. Không bịa đặt thông tin lịch sử nếu chưa chắc chắn."
)


class ChatbotServiceError(Exception):
    """Lỗi nghiệp vụ chuẩn cho proxy Chatbot API (tuyệt đối không chứa API key)."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _build_system_prompt(context: Any) -> str:
    if not isinstance(context, dict):
        return BASE_SYSTEM_PROMPT

    building_name = str(context.get("buildingName") or "").strip()
    if building_name:
        return (
            f"{BASE_SYSTEM_PROMPT} "
            f"Người dùng hiện đang xem thông tin công trình: {building_name}."
        )
    return BASE_SYSTEM_PROMPT


def _normalize_history(raw_history: Any) -> list[dict[str, str]]:
    if not isinstance(raw_history, list):
        return []

    normalized: list[dict[str, str]] = []
    for item in raw_history[-MAX_HISTORY_MESSAGES:]:
        if not isinstance(item, dict):
            continue
        role = str(item.get("role") or "").strip()
        content = str(item.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            normalized.append(
                {
                    "role": role,
                    "content": content[:MAX_USER_MESSAGE_LENGTH],
                }
            )
    return normalized


def _extract_reply_text(data: Any) -> str:
    if isinstance(data, dict):
        # Chuẩn OpenAI-compatible Chat Completions API
        choices = data.get("choices")
        if isinstance(choices, list) and choices:
            first = choices[0]
            if isinstance(first, dict):
                message_obj = first.get("message")
                if isinstance(message_obj, dict):
                    content = message_obj.get("content")
                    if isinstance(content, str) and content.strip():
                        return content.strip()
                    if isinstance(content, list):
                        parts = [
                            str(part.get("text") or "").strip()
                            for part in content
                            if isinstance(part, dict) and part.get("text")
                        ]
                        joined = "\n".join(p for p in parts if p).strip()
                        if joined:
                            return joined
                text_val = first.get("text")
                if isinstance(text_val, str) and text_val.strip():
                    return text_val.strip()

        # Fallback cho các API trả về trường trực tiếp
        for key in ("reply", "answer", "response", "content", "message"):
            val = data.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()

    raise ChatbotServiceError(
        "Phản hồi từ dịch vụ AI không chứa nội dung câu trả lời hợp lệ.",
        status_code=502,
    )


def _sanitize_error_detail(raw_detail: str) -> str:
    """Ẩn toàn bộ chuỗi giống API key trước khi trả thông báo lỗi hoặc ghi log."""
    cleaned = SECRET_REDACT_PATTERN.sub("sk-***", raw_detail or "").strip()
    return cleaned[:240]


def _normalize_completions_url(raw_url: str) -> str:
    """
    Hỗ trợ cả đường dẫn đầy đủ (`.../chat/completions`) lẫn Base URL (`https://.../v1`).
    Nếu người dùng chỉ dán Base URL kết thúc bằng `/v1`, tự động nối `/chat/completions`.
    """
    cleaned = raw_url.strip().rstrip("/")
    if cleaned.endswith("/v1"):
        return f"{cleaned}/chat/completions"
    return cleaned


def generate_chatbot_reply(
    raw_message: Any,
    session_id: Any = "",
    raw_history: Any = None,
    context: Any = None,
) -> dict[str, Any]:
    """
    Chuyển tiếp yêu cầu hội thoại từ Frontend sang Chatbot API bên ngoài thông qua Backend
    để bảo vệ khóa API bí mật (`CHATBOT_API_KEY`).
    """
    message = str(raw_message or "").strip()
    if not message:
        raise ChatbotServiceError("Vui lòng nhập nội dung câu hỏi.", status_code=400)
    if len(message) > MAX_USER_MESSAGE_LENGTH:
        raise ChatbotServiceError(
            f"Câu hỏi vượt quá giới hạn cho phép ({MAX_USER_MESSAGE_LENGTH} ký tự).",
            status_code=400,
        )

    settings = get_chatbot_settings()
    api_key = str(settings["api_key"]).strip()
    api_url = _normalize_completions_url(str(settings["api_url"]))
    model_name = str(settings["model"]).strip() or "gpt-4o-mini"
    timeout_seconds = int(settings["timeout_seconds"])

    if not api_key:
        raise ChatbotServiceError(
            "Backend chưa được cấu hình CHATBOT_API_KEY trong backend/.env.",
            status_code=503,
        )
    if not api_url:
        raise ChatbotServiceError(
            "Backend chưa được cấu hình CHATBOT_API_URL trong backend/.env.",
            status_code=503,
        )

    messages_payload: list[dict[str, str]] = [
        {"role": "system", "content": _build_system_prompt(context)},
        *_normalize_history(raw_history),
        {"role": "user", "content": message},
    ]

    request_body = json.dumps(
        {
            "model": model_name,
            "messages": messages_payload,
            "temperature": 0.6,
            "stream": False,
        }
    ).encode("utf-8")

    request = urllib.request.Request(
        url=api_url,
        data=request_body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Heritage3D-Backend/1.0",
            "Authorization": f"Bearer {api_key}",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=timeout_seconds) as resp:
            raw_response = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        status = exc.code
        detail = ""
        try:
            err_body = exc.read().decode("utf-8", errors="replace")
            parsed_err = json.loads(err_body)
            if isinstance(parsed_err, dict):
                err_obj = parsed_err.get("error")
                if isinstance(err_obj, dict) and isinstance(err_obj.get("message"), str):
                    detail = err_obj["message"].strip()
                elif isinstance(err_obj, str):
                    detail = err_obj.strip()
                elif isinstance(parsed_err.get("message"), str):
                    detail = parsed_err["message"].strip()
        except Exception:
            detail = ""

        safe_detail = _sanitize_error_detail(detail)
        print(f"[Chatbot Proxy] Upstream HTTP {status} ({api_url}): {safe_detail or 'no detail'}")

        if status == 401:
            suffix = f" Chi tiết: {safe_detail}" if safe_detail else ""
            raise ChatbotServiceError(
                "Máy chủ AI từ chối khóa API (HTTP 401). Hãy kiểm tra lại CHATBOT_API_KEY và đảm bảo CHATBOT_API_URL đúng nhà cung cấp của khóa này."
                + suffix,
                status_code=502,
            ) from exc
        if status == 403:
            suffix = f" Chi tiết: {safe_detail}" if safe_detail else ""
            raise ChatbotServiceError(
                "Yêu cầu bị từ chối quyền truy cập (HTTP 403 — có thể sai vùng/quyền model hoặc bị tường lửa chặn)."
                + suffix,
                status_code=502,
            ) from exc
        if status == 404:
            suffix = f" Chi tiết: {safe_detail}" if safe_detail else ""
            raise ChatbotServiceError(
                "Không tìm thấy endpoint hoặc tên model chatbot (HTTP 404). Vui lòng kiểm tra CHATBOT_API_URL và CHATBOT_MODEL trong backend/.env."
                + suffix,
                status_code=502,
            ) from exc
        if status == 429:
            raise ChatbotServiceError(
                "Dịch vụ chatbot đang giới hạn tốc độ hoặc hết hạn mức (HTTP 429). Vui lòng thử lại sau.",
                status_code=429,
            ) from exc

        safe_msg = safe_detail or f"Dịch vụ chatbot trả về lỗi (HTTP {status})."
        raise ChatbotServiceError(safe_msg, status_code=502) from exc
    except (TimeoutError, socket.timeout) as exc:
        raise ChatbotServiceError(
            "Hết thời gian chờ phản hồi từ dịch vụ chatbot. Vui lòng thử lại.",
            status_code=504,
        ) from exc
    except urllib.error.URLError as exc:
        if isinstance(exc.reason, (TimeoutError, socket.timeout)):
            raise ChatbotServiceError(
                "Hết thời gian chờ phản hồi từ dịch vụ chatbot. Vui lòng thử lại.",
                status_code=504,
            ) from exc
        raise ChatbotServiceError(
            "Không thể kết nối từ Backend đến dịch vụ chatbot. Vui lòng kiểm tra mạng hoặc CHATBOT_API_URL.",
            status_code=502,
        ) from exc

    try:
        parsed_response = json.loads(raw_response)
    except json.JSONDecodeError as exc:
        raise ChatbotServiceError(
            "Dịch vụ chatbot trả về dữ liệu không phải định dạng JSON hợp lệ.",
            status_code=502,
        ) from exc

    reply_text = _extract_reply_text(parsed_response)
    clean_session_id = str(session_id or "").strip()

    return {
        "success": True,
        "reply": reply_text,
        "session_id": clean_session_id or None,
        "model": model_name,
    }
