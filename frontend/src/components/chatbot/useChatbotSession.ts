import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChatbotApiError,
  ChatContextInfo,
  ChatMessageItem,
  sendChatMessage,
} from '../../services/chatbotApi';

export const WELCOME_MESSAGE_CONTENT =
  'Xin chào! Tôi có thể giúp bạn tìm hiểu về lịch sử, kiến trúc và những giá trị văn hóa của các công trình di sản.';

const SESSION_STORAGE_KEY = 'heritage_assistant_session_v1';

interface StoredSessionState {
  sessionId: string;
  messages: ChatMessageItem[];
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function createWelcomeMessage(): ChatMessageItem {
  return {
    id: 'welcome-message',
    role: 'assistant',
    content: WELCOME_MESSAGE_CONTENT,
    timestamp: new Date().toISOString(),
    status: 'sent',
  };
}

function loadInitialSession(): StoredSessionState {
  if (typeof window === 'undefined') {
    return {
      sessionId: generateId('sess'),
      messages: [createWelcomeMessage()],
    };
  }

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return {
        sessionId: generateId('sess'),
        messages: [createWelcomeMessage()],
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredSessionState>;
    const validSessionId =
      typeof parsed.sessionId === 'string' && parsed.sessionId.trim()
        ? parsed.sessionId
        : generateId('sess');

    const validMessages = Array.isArray(parsed.messages)
      ? parsed.messages
          .filter(
            (item): item is ChatMessageItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.content === 'string'
          )
          .map((item) => ({
            ...item,
            // Phục hồi trạng thái an toàn nếu tab bị reload giữa chừng lúc đang gửi
            status:
              item.status === 'sending' || item.status === 'streaming' ? 'error' : item.status,
            errorMessage:
              item.status === 'sending' || item.status === 'streaming'
                ? 'Yêu cầu trước bị gián đoạn khi tải lại trang. Bạn có thể gửi lại.'
                : item.errorMessage,
          }))
      : [];

    return {
      sessionId: validSessionId,
      messages: validMessages.length > 0 ? validMessages : [createWelcomeMessage()],
    };
  } catch {
    return {
      sessionId: generateId('sess'),
      messages: [createWelcomeMessage()],
    };
  }
}

export function useChatbotSession(context?: ChatContextInfo) {
  const initialRef = useRef<StoredSessionState | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadInitialSession();
  }

  const [sessionId, setSessionId] = useState<string>(initialRef.current.sessionId);
  const [messages, setMessages] = useState<ChatMessageItem[]>(initialRef.current.messages);
  const [isResponding, setIsResponding] = useState(false);

  const messagesRef = useRef<ChatMessageItem[]>(messages);
  messagesRef.current = messages;

  const sessionIdRef = useRef<string>(sessionId);
  sessionIdRef.current = sessionId;

  const contextRef = useRef<ChatContextInfo | undefined>(context);
  contextRef.current = context;

  const activeAbortRef = useRef<AbortController | null>(null);

  // Đồng bộ hội thoại hiện tại vào sessionStorage để không mất khi tải lại trang trong cùng tab
  useEffect(() => {
    try {
      const payload: StoredSessionState = {
        sessionId,
        messages,
      };
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage hoặc đầy bộ nhớ
    }
  }, [sessionId, messages]);

  // Hủy request đang chờ nếu toàn bộ App unmount
  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  const hasUserStarted = messages.some((msg) => msg.role === 'user');

  const sendMessage = useCallback(async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isResponding) return;

    const userMsgId = generateId('usr');
    const nowIso = new Date().toISOString();

    // Chỉ gửi lịch sử các tin nhắn thực tế (không kèm lỗi hoặc lời chào mặc định)
    const historySnapshot = messagesRef.current
      .filter((msg) => msg.id !== 'welcome-message' && msg.status === 'sent' && msg.content.trim())
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

    const optimisticUserMessage: ChatMessageItem = {
      id: userMsgId,
      role: 'user',
      content: trimmed,
      timestamp: nowIso,
      status: 'sending',
    };

    setMessages((prev) => [...prev, optimisticUserMessage]);
    setIsResponding(true);

    const abortController = new AbortController();
    activeAbortRef.current = abortController;

    let streamingAssistantId: string | null = null;

    try {
      const result = await sendChatMessage({
        message: trimmed,
        sessionId: sessionIdRef.current,
        history: historySnapshot,
        context: contextRef.current,
        signal: abortController.signal,
        onChunk: (accumulatedText) => {
          setMessages((prev) => {
            const withSentUser = prev.map((msg) =>
              msg.id === userMsgId ? { ...msg, status: 'sent' as const } : msg
            );

            if (!streamingAssistantId) {
              streamingAssistantId = generateId('ast');
              return [
                ...withSentUser,
                {
                  id: streamingAssistantId,
                  role: 'assistant',
                  content: accumulatedText,
                  timestamp: new Date().toISOString(),
                  status: 'streaming',
                },
              ];
            }

            return withSentUser.map((msg) =>
              msg.id === streamingAssistantId
                ? { ...msg, content: accumulatedText, status: 'streaming' as const }
                : msg
            );
          });
        },
      });

      if (result.sessionId && result.sessionId !== sessionIdRef.current) {
        setSessionId(result.sessionId);
      }

      setMessages((prev) => {
        const withSentUser = prev.map((msg) =>
          msg.id === userMsgId
            ? { ...msg, status: 'sent' as const, errorMessage: undefined }
            : msg
        );

        if (streamingAssistantId) {
          return withSentUser.map((msg) =>
            msg.id === streamingAssistantId
              ? { ...msg, content: result.reply, status: 'sent' as const }
              : msg
          );
        }

        return [
          ...withSentUser,
          {
            id: generateId('ast'),
            role: 'assistant',
            content: result.reply,
            timestamp: new Date().toISOString(),
            status: 'sent',
          },
        ];
      });
    } catch (err) {
      if (err instanceof ChatbotApiError && err.code === 'aborted') {
        return;
      }

      const errorText =
        err instanceof ChatbotApiError
          ? err.message
          : 'Không thể gửi câu hỏi tới Assistant. Vui lòng thử lại.';

      setMessages((prev) => {
        const cleaned = streamingAssistantId
          ? prev.filter((msg) => msg.id !== streamingAssistantId)
          : prev;

        return cleaned.map((msg) =>
          msg.id === userMsgId
            ? {
                ...msg,
                status: 'error' as const,
                errorMessage: errorText,
              }
            : msg
        );
      });
    } finally {
      if (activeAbortRef.current === abortController) {
        activeAbortRef.current = null;
      }
      setIsResponding(false);
    }
  }, [isResponding]);

  const retryMessage = useCallback(
    async (failedMessageId: string) => {
      if (isResponding) return;
      const target = messagesRef.current.find(
        (msg) => msg.id === failedMessageId && msg.role === 'user' && msg.status === 'error'
      );
      if (!target) return;

      // Xóa bản tin nhắn lỗi cũ rồi gửi lại để tránh trùng lặp
      setMessages((prev) => prev.filter((msg) => msg.id !== failedMessageId));
      await sendMessage(target.content);
    },
    [isResponding, sendMessage]
  );

  return {
    sessionId,
    messages,
    isResponding,
    hasUserStarted,
    sendMessage,
    retryMessage,
  };
}
