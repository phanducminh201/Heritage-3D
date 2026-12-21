import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import { GalleryImageItem } from '../../../../services/imageApi';

interface ImageLightboxProps {
  images: GalleryImageItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = activeIndex !== null && images[activeIndex] !== undefined;
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [renderedIndex, setRenderedIndex] = useState<number>(activeIndex ?? 0);

  // Giữ trạng thái mounted trong lúc chạy hiệu ứng thu nhỏ / mờ dần khi đóng
  useEffect(() => {
    if (isOpen && activeIndex !== null) {
      setRenderedIndex(activeIndex);
      setMounted(true);
      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setVisible(true));
      });
      return () => window.cancelAnimationFrame(raf);
    }

    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), 230);
    return () => window.clearTimeout(timer);
  }, [isOpen, activeIndex]);

  // Hỗ trợ bàn phím: ESC để đóng, mũi tên trái/phải để chuyển ảnh
  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        e.preventDefault();
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        e.preventDefault();
        onChangeIndex((activeIndex + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  if (!mounted) return null;

  const safeIndex = Math.min(Math.max(renderedIndex, 0), Math.max(images.length - 1, 0));
  const currentImage = images[safeIndex];
  if (!currentImage) return null;

  const hasMultiple = images.length > 1;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasMultiple) return;
    onChangeIndex((safeIndex - 1 + images.length) % images.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasMultiple) return;
    onChangeIndex((safeIndex + 1) % images.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Xem phóng to ảnh: ${currentImage.title}`}
      onClick={onClose}
      className={`absolute inset-0 z-30 flex items-center justify-center p-4 sm:p-6 lg:p-8 transition-all duration-250 ease-out ${
        visible
          ? 'bg-[#1D120D]/65 backdrop-blur-sm opacity-100'
          : 'bg-[#1D120D]/0 backdrop-blur-none opacity-0 pointer-events-none'
      }`}
    >
      {/* Khung Lightbox nằm gọn trong vùng nội dung bên phải, không che HomeHeader và thanh vòng cung */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-4xl max-h-[86%] flex flex-col rounded-xl overflow-hidden border border-[#E5C687]/75 bg-[#1B130F] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] transition-all duration-250 ease-out ${
          visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        {/* Nút đóng đỏ đô góc trên phải */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng xem ảnh phóng to"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#8A1414]/95 hover:bg-[#A61B1B] text-white border border-[#F5D68B]/70 shadow-lg flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Vùng hiển thị ảnh cố định chiều cao tương đối, giữ nguyên tỷ lệ gốc của ảnh */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] max-h-[68vh] flex items-center justify-center bg-[#150E0B] overflow-hidden">
          {hasMultiple && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Ảnh trước"
              className="absolute left-3 z-20 w-10 h-10 rounded-full bg-[#241813]/75 hover:bg-[#7A0C0C]/90 text-white border border-[#E5C687]/55 shadow-md flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          <img
            key={currentImage.id}
            src={currentImage.url}
            alt={currentImage.title}
            className="heritage-gallery-fade max-h-[66vh] max-w-full w-auto h-auto object-contain select-none"
          />

          {hasMultiple && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Ảnh tiếp theo"
              className="absolute right-3 z-20 w-10 h-10 rounded-full bg-[#241813]/75 hover:bg-[#7A0C0C]/90 text-white border border-[#E5C687]/55 shadow-md flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Thanh thông tin ảnh: Tên ảnh, mô tả ngắn và bộ đếm 03 / 12 */}
        <div className="shrink-0 bg-gradient-to-r from-[#241712] via-[#2B1B14] to-[#241712] border-t border-[#E5C687]/30 px-4 sm:px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <ImageIcon
              className="w-4 h-4 text-[#E5B85C] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-[15px] font-semibold text-white truncate">
                {currentImage.title}
              </h3>
              {currentImage.description && (
                <p className="text-xs text-[#EEDFC6]/85 line-clamp-1 mt-0.5">
                  {currentImage.description}
                </p>
              )}
            </div>
          </div>

          <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#F5D68B] whitespace-nowrap shrink-0">
            {padTwo(safeIndex + 1)} / {padTwo(images.length)}
          </span>
        </div>
      </div>
    </div>
  );
};
