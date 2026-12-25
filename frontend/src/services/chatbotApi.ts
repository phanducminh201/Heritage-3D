export type ChatRole = 'user' | 'assistant';

export type ChatMessageStatus = 'sent' | 'sending' | 'streaming' | 'error';

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  status: ChatMessageStatus;
  errorMessage?: string;
}

export interface ChatContextInfo {
  page: 'home' | 'detail' | 'viewer';
  buildingId?: string;
  buildingName?: string;
}

export interface ChatSendParams {
  message: string;
  sessionId: string;
  history: Pick<ChatMessageItem, 'role' | 'content'>[];
  context?: ChatContextInfo;
  signal?: AbortSignal;
  /**
   * Callback tùy chọn dùng khi API thực tế hỗ trợ streaming (SSE / chunked text).
   * Không giả lập streaming nếu API trả JSON thông thường.
   */
  onChunk?: (accumulatedText: string) => void;
}

export interface ChatApiResult {
  reply: string;
  sessionId?: string;
  raw?: unknown;
}

export type ChatbotApiErrorCode =
  | 'not_configured'
  | 'validation'
  | 'timeout'
  | 'network'
  | 'http'
  | 'invalid_response'
  | 'aborted';

export class ChatbotApiError extends Error {
  public readonly code: ChatbotApiErrorCode;
  public readonly status?: number;

  constructor(message: string, code: ChatbotApiErrorCode, status?: number) {
    super(message);
    this.name = 'ChatbotApiError';
    this.code = code;
    this.status = status;
  }
}

export const CHATBOT_MAX_MESSAGE_LENGTH = 2000;

const DEFAULT_CHATBOT_PROXY_ENDPOINT = '/api/chatbot/chat';
const DEFAULT_TIMEOUT_MS = 30000;

/**
 * Cấu hình endpoint chatbot qua biến môi trường Frontend (mặc định dùng Backend proxy `/api/chatbot/chat`).
 * Lưu ý bảo mật:
 * - Không hardcode API key bí mật tại Frontend.
 * - Khóa API được giữ an toàn tại `backend/.env` và Backend Flask sẽ gắn header xác thực khi gọi dịch vụ AI.
 */
export function getChatbotApiConfig(): {
  endpoint: string;
  timeoutMs: number;
  isConfigured: boolean;
} {
  const apiBase =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';
  const rawUrl = (import.meta.env.VITE_CHATBOT_API_URL as string | undefined)?.trim() || '';
  const endpoint = rawUrl || `${apiBase}${DEFAULT_CHATBOT_PROXY_ENDPOINT}`;
  const rawTimeout = Number(import.meta.env.VITE_CHATBOT_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout >= 3000 ? rawTimeout : DEFAULT_TIMEOUT_MS;

  return {
    endpoint,
    timeoutMs,
    isConfigured: Boolean(endpoint),
  };
}

/**
 * Chuẩn hóa nội dung câu hỏi đầu vào trước khi gửi đến API.
 */
export function validateChatInput(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    throw new ChatbotApiError('Vui lòng nhập nội dung câu hỏi trước khi gửi.', 'validation');
  }
  if (trimmed.length > CHATBOT_MAX_MESSAGE_LENGTH) {
    throw new ChatbotApiError(
      `Câu hỏi quá dài (tối đa ${CHATBOT_MAX_MESSAGE_LENGTH} ký tự). Vui lòng rút gọn nội dung.`,
      'validation'
    );
  }
  return trimmed;
}

/**
 * Ánh xạ request body gửi tới API chatbot.
 * Khi người dùng bổ sung đặc tả API thực tế, chỉ cần điều chỉnh đúng tên field tại đây
 * mà không phải sửa bất kỳ component giao diện nào.
 */
function buildChatbotRequestBody(params: ChatSendParams): Record<string, unknown> {
  return {
    message: params.message,
    session_id: params.sessionId,
    history: params.history.map((item) => ({
      role: item.role,
      content: item.content,
    })),
    ...(params.context ? { context: params.context } : {}),
  };
}

/**
 * Trích xuất nội dung phản hồi từ response JSON của API chatbot.
 * Khi có schema response chính thức, cố định lại đúng trường trả về tại đây.
 */
function extractReplyFromJson(payload: unknown): { reply: string; sessionId?: string } {
  if (typeof payload === 'string' && payload.trim()) {
    return { reply: payload.trim() };
  }

  if (!payload || typeof payload !== 'object') {
    throw new ChatbotApiError(
      'Phản hồi từ API chatbot không đúng định dạng dữ liệu mong đợi.',
      'invalid_response'
    );
  }

  const record = payload as Record<string, unknown>;
  const nestedData =
    record.data && typeof record.data === 'object'
      ? (record.data as Record<string, unknown>)
      : null;

  const candidateFields = [
    record.reply,
    record.answer,
    record.response,
    record.message,
    record.content,
    record.text,
    nestedData?.reply,
    nestedData?.answer,
    nestedData?.response,
    nestedData?.message,
    nestedData?.content,
  ];

  const replyText = candidateFields.find(
    (value): value is string => typeof value === 'string' && value.trim().length > 0
  );

  if (!replyText) {
    throw new ChatbotApiError(
      'Không tìm thấy nội dung câu trả lời trong phản hồi từ API chatbot.',
      'invalid_response'
    );
  }

  const sessionIdCandidate =
    record.session_id ?? record.sessionId ?? nestedData?.session_id ?? nestedData?.sessionId;

  return {
    reply: replyText,
    sessionId: typeof sessionIdCandidate === 'string' ? sessionIdCandidate : undefined,
  };
}

/**
 * Đọc phản hồi streaming thực sự từ API nếu máy chủ trả về `text/event-stream` hoặc `text/plain` stream.
 * Không tự giả lập hiệu ứng streaming khi API trả JSON thông thường.
 */
async function readStreamingResponse(
  response: Response,
  onChunk?: (accumulatedText: string) => void
): Promise<ChatApiResult> {
  if (!response.body) {
    const text = (await response.text()).trim();
    if (!text) {
      throw new ChatbotApiError('Phản hồi streaming từ API chatbot bị trống.', 'invalid_response');
    }
    onChunk?.(text);
    return { reply: text };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const contentType = response.headers.get('content-type') || '';
  const isEventStream = contentType.includes('text/event-stream');

  let accumulated = '';
  let sseBuffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      const decoded = decoder.decode(value, { stream: true });

      if (!isEventStream) {
        accumulated += decoded;
        onChunk?.(accumulated);
        continue;
      }

      sseBuffer += decoded;
      const lines = sseBuffer.split(/\r?\n/);
      sseBuffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const dataPart = line.slice(5).trim();
        if (!dataPart || dataPart === '[DONE]') continue;

        let delta = dataPart;
        try {
          const parsed = JSON.parse(dataPart) as Record<string, unknown>;
          const token =
            parsed.delta ?? parsed.token ?? parsed.chunk ?? parsed.reply ?? parsed.content;
          if (typeof token === 'string') {
            delta = token;
          }
        } catch {
          // Giữ nguyên chuỗi thuần nếu chunk SSE không phải JSON
        }

        accumulated += delta;
        onChunk?.(accumulated);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const finalText = accumulated.trim();
  if (!finalText) {
    throw new ChatbotApiError('API chatbot kết thúc stream nhưng không có nội dung.', 'invalid_response');
  }

  return { reply: finalText };
}

/**
 * Gửi câu hỏi của người dùng tới API chatbot hiện có với timeout, abort và xử lý lỗi đầy đủ.
 */
export async function sendChatMessage(params: ChatSendParams): Promise<ChatApiResult> {
  const cleanMessage = validateChatInput(params.message);
  const { endpoint, timeoutMs, isConfigured } = getChatbotApiConfig();

  if (!isConfigured) {
    throw new ChatbotApiError(
      'API chatbot chưa được cấu hình. Vui lòng bổ sung biến môi trường VITE_CHATBOT_API_URL (hoặc kết nối qua Backend proxy) để Assistant có thể phản hồi.',
      'not_configured'
    );
  }

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (params.signal) {
    if (params.signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new ChatbotApiError('Yêu cầu gửi tin nhắn đã bị hủy.', 'aborted');
    }
    params.signal.addEventListener('abort', handleExternalAbort, { once: true });
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream, text/plain',
      },
      body: JSON.stringify(
        buildChatbotRequestBody({
          ...params,
          message: cleanMessage,
        })
      ),
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ChatbotApiError(
        'Hết thời gian chờ phản hồi từ máy chủ chatbot. Vui lòng thử gửi lại.',
        'timeout'
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ChatbotApiError('Đã hủy yêu cầu gửi tin nhắn.', 'aborted');
    }
    throw new ChatbotApiError(
      'Không thể kết nối đến API chatbot. Vui lòng kiểm tra kết nối mạng hoặc trạng thái máy chủ.',
      'network'
    );
  } finally {
    window.clearTimeout(timeoutId);
    params.signal?.removeEventListener('abort', handleExternalAbort);
  }

  const contentType = response.headers.get('content-type') || '';

  if (!response.ok) {
    let serverMessage = '';
    try {
      if (contentType.includes('application/json')) {
        const errJson = (await response.json()) as Record<string, unknown>;
        const rawErr = errJson.error ?? errJson.message ?? errJson.detail;
        if (typeof rawErr === 'string') {
          serverMessage = rawErr.trim();
        }
      } else {
        serverMessage = (await response.text()).trim().slice(0, 200);
      }
    } catch {
      serverMessage = '';
    }

    throw new ChatbotApiError(
      serverMessage || `API chatbot trả về lỗi (HTTP ${response.status}). Vui lòng thử lại sau.`,
      'http',
      response.status
    );
  }

  // Tận dụng streaming thực sự nếu API trả về SSE hoặc text stream
  if (contentType.includes('text/event-stream') || contentType.includes('text/plain')) {
    return readStreamingResponse(response, params.onChunk);
  }

  let jsonPayload: unknown;
  try {
    jsonPayload = await response.json();
  } catch {
    throw new ChatbotApiError(
      'Không thể đọc dữ liệu JSON từ phản hồi của API chatbot.',
      'invalid_response'
    );
  }

  const extracted = extractReplyFromJson(jsonPayload);
  return {
    reply: extracted.reply,
    sessionId: extracted.sessionId,
    raw: jsonPayload,
  };
}
