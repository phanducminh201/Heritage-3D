import React, { useEffect, useRef } from 'react';
import { ChatMessageItem } from '../../services/chatbotApi';
import { AssistantLogo } from './AssistantLogo';
import { ChatbotWatermark } from './ChatbotWatermark';
import { ChatMessage } from './ChatMessage';
import { SuggestedQuestions } from './SuggestedQuestions';

interface ChatMessagesProps {
  messages: ChatMessageItem[];
  isResponding: boolean;
  hasUserStarted: boolean;
  onSelectSuggestion: (question: string) => void;
  onRetryMessage: (messageId: string) => void;
}

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  isResponding,
  hasUserStarted,
  onSelectSuggestion,
  onRetryMessage,
}) => {
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  const isStreamingReply = messages.some((msg) => msg.status === 'streaming');

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isResponding]);

  return (
    <div className="relative flex-1 min-h-0 bg-[#F8F3E8] overflow-hidden flex flex-col">
      {/* Watermark logo Trường KTCN đã tách nền trắng, nằm dưới lớp hội thoại */}
      <ChatbotWatermark />

      {/* Danh sách tin nhắn */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Nội dung hội thoại với Assistant"
        className="relative z-10 flex-1 overflow-y-auto heritage-scroll px-3.5 py-4 space-y-3"
      >
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            onRetry={onRetryMessage}
            disableRetry={isResponding}
          />
        ))}

        {/* Tối đa 2 câu hỏi gợi ý — tự động ẩn sau khi người dùng bắt đầu hội thoại */}
        {!hasUserStarted && (
          <SuggestedQuestions
            onSelectQuestion={onSelectSuggestion}
            disabled={isResponding}
          />
        )}

        {/* Trạng thái Assistant đang phản hồi (ẩn nếu đang hiển thị chunk streaming thực) */}
        {isResponding && !isStreamingReply && (
          <div className="flex items-start gap-2" aria-label="Assistant đang phản hồi">
            <div
              aria-hidden="true"
              className="w-8 h-8 p-0 rounded-full bg-[#821813] border border-[#B18A4A]/80 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs overflow-hidden"
            >
              <AssistantLogo className="w-[22px] h-[22px] p-0" />
            </div>

            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[#FFFDF8] border border-[#DFD1B7] text-[#6E5C49] text-xs shadow-[0_1px_3px_rgba(69,55,44,0.06)]">
              <span>Assistant đang phản hồi</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B18A4A] animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#B18A4A] animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#B18A4A] animate-bounce [animation-delay:300ms]" />
              </span>
            </div>
          </div>
        )}

        <div ref={bottomAnchorRef} />
      </div>
    </div>
  );
};
