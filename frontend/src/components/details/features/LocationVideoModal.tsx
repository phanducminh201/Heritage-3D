import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, MapPin, RefreshCw, X } from 'lucide-react';

export interface LocationVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  buildingName: string;
  posterUrl?: string;
  description?: string;
  portalContainer?: HTMLElement | null;
}

const CLOSE_ANIMATION_MS = 200;

export const LocationVideoModal: React.FC<LocationVideoModalProps> = ({
  isOpen,
  onClose,
  videoUrl,
  buildingName,
  posterUrl,
  description,
  portalContainer,
}) => {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const isOpenRef = useRef(isOpen);
  const hasAttemptedAutoPlayRef = useRef(false);

  isOpenRef.current = isOpen;

  const titleId = useId();
  const descriptionId = useId();

  const stopVideoPlayback = useCallback(() => {
    hasAttemptedAutoPlayRef.current = false;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    try {
      videoEl.pause();
      videoEl.currentTime = 0;
    } catch {
      // Bỏ qua nếu media chưa nạp xong metadata
    }
  }, []);

  // Quản lý chu kỳ mở/đóng mượt mà (fade-in + scale), giải phóng video và khôi phục focus không làm cuộn trang
  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      hasAttemptedAutoPlayRef.current = false;
      setIsMounted(true);
      setPlaybackError(null);
      setIsBuffering(true);

      let frame2 = 0;
      const frame1 = window.requestAnimationFrame(() => {
        frame2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
          closeButtonRef.current?.focus({ preventScroll: true });
        });
      });

      return () => {
        window.cancelAnimationFrame(frame1);
        window.cancelAnimationFrame(frame2);
      };
    }

    // Dừng phát ngay khi bắt đầu đóng popup
    stopVideoPlayback();
    setIsVisible(false);

    const timer = window.setTimeout(() => {
      setIsMounted(false);
      setIsBuffering(false);
      setPlaybackError(null);

      const previousEl = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (previousEl && previousEl.isConnected) {
        previousEl.focus({ preventScroll: true });
      }
    }, CLOSE_ANIMATION_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen, stopVideoPlayback]);

  // Đảm bảo dừng phát khi component unmount
  useEffect(() => {
    return () => {
      stopVideoPlayback();
    };
  }, [stopVideoPlayback]);

  // Hỗ trợ đóng bằng phím ESC và giữ focus trong popup khi nhấn Tab
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), video, [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleRetry = useCallback(() => {
    hasAttemptedAutoPlayRef.current = false;
    setPlaybackError(null);
    setIsBuffering(true);
    setReloadToken((prev) => prev + 1);
  }, []);

  const handleCanPlay = useCallback(() => {
    setIsBuffering(false);
    setPlaybackError(null);

    const videoEl = videoRef.current;
    if (!videoEl || !isOpenRef.current || hasAttemptedAutoPlayRef.current) {
      return;
    }

    hasAttemptedAutoPlayRef.current = true;
    if (!videoEl.paused) {
      return;
    }

    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        // Fallback nếu trình duyệt chặn tự động phát có âm thanh
        if (err instanceof DOMException && err.name === 'NotAllowedError' && isOpenRef.current) {
          videoEl.muted = true;
          videoEl.play().catch(() => {
            // Người dùng vẫn có thể nhấn nút phát trực tiếp trên trình phát
          });
        }
      });
    }
  }, []);

  const handleMediaError = useCallback(() => {
    setIsBuffering(false);
    setPlaybackError(
      'Không thể tải video vị trí của công trình. Vui lòng kiểm tra kết nối máy chủ Backend hoặc thử tải lại.'
    );
  }, []);

  if (!isMounted) {
    return null;
  }

  const captionText =
    description || `Khám phá vị trí địa lý và tọa độ của công trình ${buildingName}.`;

  const modalNode = (
    <div
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className={`pointer-events-auto fixed lg:absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-5 lg:p-6 bg-[#1B110C]/65 backdrop-blur-xs transition-opacity duration-200 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(event) => event.stopPropagation()}
        className={`relative w-full max-w-3xl max-h-full flex flex-col overflow-hidden rounded-xl bg-[#FCF8F1] border border-[#DFCCA8] shadow-[0_24px_60px_-14px_rgba(24,12,6,0.58)] transition-all duration-200 ease-out ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2'
        }`}
      >
        {/* Thanh tiêu đề nhỏ gọn kèm nút đóng X góc trên bên phải */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-gradient-to-r from-[#F6ECDC] via-[#FAF3E6] to-[#F4E8D4] border-b border-[#E6D6BA]">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#EFE0C3] border border-[#DEC392] text-[#8A1414] shrink-0">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <h3
              id={titleId}
              className="font-display text-lg sm:text-xl font-bold text-[#8A1414] truncate"
            >
              Vị trí &amp; tọa độ · {buildingName}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ video vị trí công trình"
            title="Đóng (ESC)"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F2E5CE] hover:bg-[#8A1414] text-[#7A1E14] hover:text-white border border-[#DEC497] hover:border-[#8A1414] transition-colors duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B49] focus-visible:ring-offset-1"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Khu vực trình phát video tỷ lệ 16:9 */}
        <div className="p-3 sm:p-4 bg-[#F5ECDD]/60">
          <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-[#18120E] border border-[#DEC9A4] shadow-inner">
            <video
              ref={videoRef}
              key={`${videoUrl}-${reloadToken}`}
              controls
              preload="auto"
              playsInline
              poster={posterUrl}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={handleCanPlay}
              onPlaying={() => {
                setIsBuffering(false);
                setPlaybackError(null);
              }}
              onError={handleMediaError}
              className="w-full h-full object-contain bg-[#18120E]"
            >
              <source src={videoUrl} type="video/mp4" onError={handleMediaError} />
              Trình duyệt của bạn không hỗ trợ phát video HTML5 định dạng MP4.
            </video>

            {/* Trạng thái đang tải/đệm video */}
            {isBuffering && !playbackError && (
              <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1F140E]/82 backdrop-blur-xs border border-[#E5C687]/45 text-xs text-[#FAF0DF] shadow-md">
                <Loader2 className="w-3.5 h-3.5 text-[#F5D061] animate-spin" aria-hidden="true" />
                <span>Đang tải video…</span>
              </div>
            )}

            {/* Trạng thái lỗi tải video */}
            {playbackError && (
              <div className="absolute inset-0 z-10 bg-[#1B120E]/90 backdrop-blur-xs flex flex-col items-center justify-center p-5 text-center space-y-3">
                <AlertTriangle className="w-7 h-7 text-[#F5D061]" aria-hidden="true" />
                <p className="text-xs sm:text-sm text-[#FAF0DF] max-w-md leading-relaxed">
                  {playbackError}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8A1414] hover:bg-[#A61B1B] text-white text-xs sm:text-sm font-semibold border border-[#E5C687]/50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tải lại video</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mô tả bên dưới video */}
        <div className="px-4 sm:px-5 py-3 bg-[#FCF8F1] border-t border-[#E8DAC2]">
          <p
            id={descriptionId}
            className="text-xs sm:text-sm text-[#4A3D32] text-center leading-relaxed"
          >
            {captionText}
          </p>
        </div>
      </div>
    </div>
  );

  if (portalContainer) {
    return createPortal(modalNode, portalContainer);
  }

  return modalNode;
};
