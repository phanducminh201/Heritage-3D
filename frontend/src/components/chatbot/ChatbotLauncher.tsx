import React from 'react';
import { AssistantLogo } from './AssistantLogo';

interface ChatbotLauncherProps {
  onClick: () => void;
  offsetForFooter?: boolean;
}

export const ChatbotLauncher: React.FC<ChatbotLauncherProps> = ({
  onClick,
  offsetForFooter = false,
}) => {
  const positionClass = offsetForFooter
    ? 'bottom-[82px] right-4 sm:right-6'
    : 'bottom-5 right-4 sm:bottom-6 sm:right-6';

  return (
    <div className={`fixed ${positionClass} z-50 group/launcher flex items-center`}>
      {/* Tooltip hiển thị nhẹ nhàng bên trái nút nổi khi hover hoặc focus */}
      <span
        role="tooltip"
        className="pointer-events-none mr-3 whitespace-nowrap rounded-full bg-[#45372C]/95 text-[#FFFDF8] border border-[#B18A4A]/65 px-3 py-1.5 text-xs font-medium shadow-md opacity-0 translate-x-1.5 group-hover/launcher:opacity-100 group-hover/launcher:translate-x-0 group-focus-within/launcher:opacity-100 group-focus-within/launcher:translate-x-0 transition-all duration-200 hidden sm:inline-block"
      >
        Trò chuyện cùng Assistant
      </span>

      <button
        type="button"
        onClick={onClick}
        aria-label="Trò chuyện cùng Assistant"
        className="relative w-[62px] h-[62px] p-0 rounded-full bg-[#821813] text-[#F9E7C4] border-2 border-[#B18A4A]/85 shadow-[0_12px_28px_-6px_rgba(74,16,12,0.52)] hover:shadow-[0_20px_40px_-6px_rgba(74,16,12,0.72),0_0_0_4px_rgba(177,138,74,0.22)] hover:-translate-y-1.5 hover:scale-105 active:translate-y-0 active:scale-95 flex items-center justify-center overflow-hidden transition-all duration-250 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18A4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F3E8]"
      >
        <AssistantLogo className="w-[42px] h-[42px] p-0 transition-transform duration-250 ease-out group-hover/launcher:scale-110" />
      </button>
    </div>
  );
};
