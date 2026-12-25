import React from 'react';
import { Minus, X } from 'lucide-react';
import { AssistantLogo } from './AssistantLogo';

interface ChatHeaderProps {
  onMinimize: () => void;
  onClose: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({ onMinimize, onClose }) => {
  return (
    <header className="relative flex items-center justify-between gap-3 px-4 py-3 bg-[#821813] text-[#FFFDF8] border-b border-[#B18A4A]/55 shrink-0 select-none">
      {/* Viền nhấn vàng đồng mảnh phía trên */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B18A4A]/35 via-[#DFC07D] to-[#B18A4A]/35"
      />

      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-10 h-10 p-0 rounded-full bg-[#821813] border border-[#B18A4A]/85 flex items-center justify-center shadow-xs shrink-0 overflow-hidden">
          <AssistantLogo className="w-[28px] h-[28px] p-0" />
        </div>

        <div className="min-w-0">
          <h2 className="text-[13.5px] font-bold tracking-[0.12em] uppercase text-[#FFFDF8] leading-tight truncate">
            ASSISTANT
          </h2>
          <p className="text-[11px] text-[#F2DFBE]/90 leading-snug truncate mt-0.5">
            Đồng hành cùng bạn khám phá di sản
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="Thu nhỏ cửa sổ Assistant"
          title="Thu nhỏ"
          className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#F5E4C8] hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A]"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ Assistant"
          title="Đóng"
          className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#F5E4C8] hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
