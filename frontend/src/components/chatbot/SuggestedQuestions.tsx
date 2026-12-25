import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Tối đa 2 câu hỏi gợi ý khi người dùng bắt đầu mở phiên hội thoại.
 */
export const SUGGESTED_QUESTIONS: readonly string[] = [
  'Lịch sử hình thành Nghênh Lương Đình?',
  'Đặc điểm kiến trúc nổi bật của công trình?',
];

interface SuggestedQuestionsProps {
  onSelectQuestion: (question: string) => void;
  disabled?: boolean;
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
  onSelectQuestion,
  disabled = false,
}) => {
  return (
    <div className="pl-9 pr-1 pt-1 space-y-2" aria-label="Câu hỏi gợi ý">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7B6752]">
        <Sparkles className="w-3 h-3 text-[#B18A4A] shrink-0" aria-hidden="true" />
        <span>Gợi ý câu hỏi</span>
      </div>

      <div className="flex flex-col items-start gap-1.5">
        {SUGGESTED_QUESTIONS.slice(0, 2).map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelectQuestion(question)}
            className="text-left text-[12.5px] leading-snug px-3 py-2 rounded-xl bg-[#FFFDF8]/95 hover:bg-white text-[#45372C] hover:text-[#821813] border border-[#DFD1B7] hover:border-[#B18A4A] shadow-[0_1px_2px_rgba(69,55,44,0.06)] transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A]"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
};
