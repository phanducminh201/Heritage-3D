import React, { useCallback, useState } from 'react';
import { ChatContextInfo } from '../../services/chatbotApi';
import { ChatbotLauncher } from './ChatbotLauncher';
import { ChatbotWindow } from './ChatbotWindow';
import { useChatbotSession } from './useChatbotSession';

interface HeritageAssistantProps {
  context: ChatContextInfo;
  offsetForFooter?: boolean;
}

/**
 * Component gốc quản lý Trợ lý Di sản Assistant ở cấp App.
 * Giữ nguyên toàn bộ phiên hội thoại khi thu nhỏ, đóng/mở lại hoặc chuyển trang trong website.
 */
export const HeritageAssistant: React.FC<HeritageAssistantProps> = ({
  context,
  offsetForFooter = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const { messages, isResponding, hasUserStarted, sendMessage, retryMessage } =
    useChatbotSession(context);

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const handleMinimize = useCallback(() => {
    setIsMinimized(true);
  }, []);

  const handleRestore = useCallback(() => {
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setIsMinimized(false);
  }, []);

  return (
    <>
      {!isOpen && (
        <ChatbotLauncher
          onClick={handleOpen}
          offsetForFooter={offsetForFooter}
        />
      )}

      <ChatbotWindow
        isOpen={isOpen}
        isMinimized={isMinimized}
        messages={messages}
        isResponding={isResponding}
        hasUserStarted={hasUserStarted}
        offsetForFooter={offsetForFooter}
        onSendMessage={(text) => void sendMessage(text)}
        onRetryMessage={(id) => void retryMessage(id)}
        onMinimize={handleMinimize}
        onRestore={handleRestore}
        onClose={handleClose}
      />
    </>
  );
};
