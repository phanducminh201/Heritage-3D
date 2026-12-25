import React, { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { ChatMessageItem } from '../../services/chatbotApi';
import { AssistantLogo } from './AssistantLogo';
import { ChatHeader } from './ChatHeader';
import { ChatInput } from './ChatInput';
import { ChatMessages } from './ChatMessages';

interface ChatbotWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  messages: ChatMessageItem[];
  isResponding: boolean;
  hasUserStarted: boolean;
  offsetForFooter?: boolean;
  onSendMessage: (message: string) => void;
  onRetryMessage: (messageId: string) => void;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
}

const ANIMATION_MS = 200;

export const ChatbotWindow: React.FC<ChatbotWindowProps> = ({
  isOpen,
  isMinimized,
  messages,
  isResponding,
  hasUserStarted,
  offsetForFooter = false,
  onSendMessage,
  onRetryMessage,
  onMinimize,
  onRestore,
  onClose,
}) => {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      let frame2 = 0;
      const frame1 = window.requestAnimationFrame(() => {
        frame2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(frame1);
        window.cancelAnimationFrame(frame2);
      };
    }

    setIsVisible(false);
    const timer = window.setTimeout(() => {
      setIsMounted(false);
    }, ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isMounted) {
    return null;
  }

  const bottomPositionClass = offsetForFooter
    ? 'bottom-[82px] right-3 sm:right-6'
    : 'bottom-4 right-3 sm:bottom-6 sm:right-6';

  // Trạng thái thu nhỏ: thanh gọn ở góc dưới bên phải, giữ nguyên toàn bộ nội dung phiên hội thoại
  if (isMinimized) {
    return (
      <div
        role="region"
        aria-label="Assistant đang thu nhỏ"
        className={`fixed ${bottomPositionClass} z-50 transition-all duration-200 ease-out origin-bottom-right ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2'
        }`}
      >
        <div className="flex items-center gap-2 pl-2.5 pr-2 py-2 rounded-full bg-[#821813] text-[#FFFDF8] border border-[#B18A4A]/75 shadow-[0_12px_30px_-8px_rgba(45,16,10,0.48)]">
          <button
            type="button"
            onClick={onRestore}
            aria-label="Mở lại cửa sổ trò chuyện Assistant"
            className="flex items-center gap-2.5 pr-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A] rounded-full"
          >
            <span className="w-9 h-9 p-0 rounded-full bg-[#821813] border border-[#B18A4A]/80 flex items-center justify-center shrink-0 overflow-hidden">
              <AssistantLogo className="w-[25px] h-[25px] p-0" />
            </span>
            <span className="text-xs font-bold tracking-[0.1em] uppercase whitespace-nowrap">
              ASSISTANT
            </span>
            <Maximize2 className="w-3.5 h-3.5 text-[#EED39C]" aria-hidden="true" />
          </button>

          <span className="h-4 w-px bg-[#B18A4A]/40" aria-hidden="true" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Assistant"
            title="Đóng"
            className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#F5E4C8] hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const heightClass = offsetForFooter
    ? 'h-[min(540px,calc(100vh-10.5rem))]'
    : 'h-[min(560px,calc(100vh-6.5rem))]';

  return (
    <section
      role="dialog"
      aria-label="Trợ lý di sản Assistant"
      aria-modal="false"
      className={`fixed ${bottomPositionClass} z-50 w-[calc(100vw-1.5rem)] sm:w-[390px] max-w-[410px] ${heightClass} flex flex-col overflow-hidden rounded-2xl bg-[#F8F3E8] border border-[#DFD1B7] shadow-[0_22px_54px_-14px_rgba(52,22,12,0.42),0_8px_20px_-8px_rgba(52,22,12,0.22)] transition-all duration-200 ease-out origin-bottom-right ${
        isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
      }`}
    >
      <ChatHeader onMinimize={onMinimize} onClose={onClose} />

      <ChatMessages
        messages={messages}
        isResponding={isResponding}
        hasUserStarted={hasUserStarted}
        onSelectSuggestion={onSendMessage}
        onRetryMessage={onRetryMessage}
      />

      <ChatInput
        onSend={onSendMessage}
        disabled={isResponding}
        autoFocus={isOpen && !isMinimized}
      />
    </section>
  );
};
