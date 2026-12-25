import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { ChatMessageItem } from '../../services/chatbotApi';
import { AssistantLogo } from './AssistantLogo';
import { ChatMarkdownContent } from './markdownRenderer';

interface ChatMessageProps {
  message: ChatMessageItem;
  onRetry?: (messageId: string) => void;
  disableRetry?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onRetry,
  disableRetry = false,
}) => {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[84%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-[#EFE2C6] border border-[#DECAA4] text-[#45372C] text-[13.5px] leading-relaxed shadow-[0_1px_2px_rgba(69,55,44,0.06)] whitespace-pre-wrap break-words">
          {message.content}
        </div>

        {message.status === 'sending' && (
          <span className="text-[11px] text-[#7D6B57] pr-1">Đang gửi...</span>
        )}

        {message.status === 'error' && (
          <div
            role="alert"
            className="max-w-[88%] rounded-xl bg-[#FDF2F0] border border-[#E3B8B2] px-3 py-2 text-[12px] text-[#821813] space-y-1.5 shadow-2xs"
          >
            <div className="flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9B2821]" aria-hidden="true" />
              <span className="leading-snug">
                {message.errorMessage || 'Gửi thất bại. Vui lòng thử lại.'}
              </span>
            </div>

            {onRetry && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={disableRetry}
                  onClick={() => onRetry(message.id)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#821813] hover:text-[#9B2821] underline underline-offset-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Thử gửi lại</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <div
        aria-hidden="true"
        className="w-8 h-8 p-0 rounded-full bg-[#821813] border border-[#B18A4A]/80 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs overflow-hidden"
      >
        <AssistantLogo className="w-[22px] h-[22px] p-0" />
      </div>

      <div className="max-w-[84%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[#FFFDF8] border border-[#DFD1B7] text-[#45372C] text-[13.5px] shadow-[0_1px_3px_rgba(69,55,44,0.06)]">
        <ChatMarkdownContent content={message.content} />
      </div>
    </div>
  );
};
