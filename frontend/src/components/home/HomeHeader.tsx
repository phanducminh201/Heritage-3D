import React from 'react';
import { ChevronRight, Home } from 'lucide-react';

interface HomeHeaderProps {
  onNavigateHome: () => void;
  /** Khi truyền vào (ví dụ trên Trang chi tiết), hiển thị breadcrumb bên phải: Trang chủ > ... */
  breadcrumbCurrent?: string;
  /** Nội dung tùy chọn đặt ở góc phải Header khi không dùng breadcrumb (ví dụ 2 logo đơn vị trên Trang chủ) */
  rightContent?: React.ReactNode;
  /** 'transparent': nền kính trong suốt làm mờ nhẹ đè lên ảnh Banner; 'solid': nền đỏ đô đặc tiêu chuẩn */
  overlayMode?: 'solid' | 'transparent';
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  onNavigateHome,
  breadcrumbCurrent,
  rightContent,
  overlayMode = 'solid',
}) => {
  const isTransparent = overlayMode === 'transparent';

  return (
    <header
      className={`sticky top-0 z-30 w-full text-white shrink-0 transition-all duration-400 ease-out ${
        isTransparent
          ? 'bg-transparent border-b border-transparent shadow-none'
          : 'bg-[#7A0C0C] border-b border-[#D9AF52]/40 shadow-md'
      }`}
    >
      {/* Lớp tối và mờ dần về phía đỉnh (không tạo đường cắt ngang ở đáy Header) */}
      {isTransparent && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/82 via-black/42 to-transparent z-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-20 backdrop-blur-[3px] z-0"
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 1) 15%, rgba(0, 0, 0, 0) 100%)',
              maskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 1) 15%, rgba(0, 0, 0, 0) 100%)',
            }}
          />
        </>
      )}

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Biểu trưng di sản & liên kết Trang chủ */}
        <div className="flex items-center justify-start min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 text-left group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061] rounded-md py-1"
            aria-label="Về trang chủ Bảo tàng Di sản số - Di sản Kiến trúc"
          >
            <span className="w-11 h-11 rounded-full bg-white border border-[#E5B85C]/75 flex items-center justify-center shrink-0 overflow-hidden shadow-sm group-hover:border-[#F7D774] transition-colors">
              <img
                src="/src/assets/images/logo_web.jpg"
                alt="Logo Bảo tàng di sản số"
                className="w-full h-full object-cover"
                style={{ transform: 'scale(1.75) translateY(5%)' }}
              />
            </span>
            <span className="hidden md:flex flex-col leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
              <span className="font-script text-[19px] text-[#F7D774] font-semibold tracking-wide whitespace-nowrap">
                BẢO TÀNG DI SẢN SỐ
              </span>
              <span className="font-script text-[14px] text-[#F7E8C8]/95 font-medium tracking-wide whitespace-nowrap">
                Đánh Thức Di Sản - Kết Nối Tương Lai
              </span>
            </span>
          </button>
        </div>

        {/* Tên nền tảng trung tâm theo bố cục tham khảo */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061] rounded px-2 py-1">
          <h1 className="font-script text-xl sm:text-[26px] md:text-[30px] font-bold tracking-[0.04em] text-[#F7D774] text-center whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
            DI SẢN KIẾN TRÚC
          </h1>
        </button>

        {/* Khu vực bên phải: Breadcrumb (Trang chi tiết) hoặc nội dung cân đối bên phải (Trang chủ) */}
        <div className="flex items-center justify-end min-w-0">
          {breadcrumbCurrent ? (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-[13px] text-[#F4E6CC] min-w-0"
            >
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 text-[#F4E6CC] hover:text-[#F7D060] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:underline"
              >
                <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Trang chủ</span>
              </button>
              <ChevronRight
                className="w-3.5 h-3.5 text-[#D9AF52]/80 shrink-0"
                aria-hidden="true"
              />
              <span className="text-white/95 font-medium truncate hidden sm:inline">
                {breadcrumbCurrent}
              </span>
            </nav>
          ) : (
            rightContent ?? null
          )}
        </div>
      </div>
    </header>
  );
};
