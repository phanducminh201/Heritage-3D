import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, SendHorizontal } from 'lucide-react';
import { CHATBOT_MAX_MESSAGE_LENGTH } from '../../services/chatbotApi';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  disabled = false,
  autoFocus = false,
}) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  const trimmedValue = value.trim();
  const canSend = trimmedValue.length > 0 && !disabled;

  const submitCurrentValue = useCallback(() => {
    const clean = value.trim();
    if (!clean || disabled) return;
    onSend(clean);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value, disabled, onSend]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Bỏ qua khi đang gõ dấu tiếng Việt qua IME
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitCurrentValue();
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitCurrentValue();
  };

  return (
    <div className="bg-[#F8F3E8] border-t border-[#DFD1B7] px-3 py-2.5 shrink-0">
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 rounded-2xl bg-[#FFFDF8] border border-[#DFD1B7] focus-within:border-[#B18A4A] focus-within:ring-2 focus-within:ring-[#B18A4A]/20 px-3 py-1.5 transition-all"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          maxLength={CHATBOT_MAX_MESSAGE_LENGTH}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Nhập câu hỏi của bạn..."
          aria-label="Nhập câu hỏi cho Assistant"
          className="flex-1 resize-none bg-transparent py-1.5 text-[13.5px] text-[#45372C] placeholder:text-[#8E7D6A] leading-snug max-h-24 overflow-y-auto heritage-scroll focus:outline-none disabled:opacity-65"
        />

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Gửi câu hỏi"
          title={disabled ? 'Đang xử lý...' : 'Gửi (Enter)'}
          className="w-9 h-9 rounded-full bg-[#9B2821] hover:bg-[#821813] text-[#FFFDF8] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:bg-[#CBBBA3] disabled:text-[#FFFDF8]/85 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A]"
        >
          {disabled ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <SendHorizontal className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {/* Thông báo ngắn gọn, minh bạch về quyền riêng tư & vận hành */}
      <p className="mt-1.5 px-1 text-[10.5px] text-[#837260] text-center leading-tight">
        Nội dung trao đổi có thể được ghi nhận nhằm phục vụ vận hành và cải thiện hệ thống.
      </p>
    </div>
  );
};
