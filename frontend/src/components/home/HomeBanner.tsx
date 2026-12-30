import React, { useEffect, useMemo, useState } from 'react';
import { BuildingItem } from '../../data/buildings';

interface HomeBannerProps {
  featuredBuilding: BuildingItem;
  backgroundImage?: string;
  onSelectBuilding: (buildingId: string) => void;
  onScrollToList: () => void;
}

/**
 * Tự động quét và chỉ lấy ảnh nằm trong thư mục chuyên dụng cho Banner:
 * `frontend/src/assets/images/banner/`
 * Bạn chỉ cần thả/xóa ảnh (.jpg, .jpeg, .png, .webp, .avif) vào thư mục này,
 * Banner sẽ tự động hiển thị theo thứ tự tên file mà không cần sửa code.
 */
const BANNER_IMAGE_MODULES = import.meta.glob<string>(
  '../../assets/images/banner/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  {
    eager: true,
    import: 'default',
  }
);

const BANNER_IMAGES: string[] = Object.entries(BANNER_IMAGE_MODULES)
  .sort(([pathA], [pathB]) => pathA.localeCompare(pathB, undefined, { numeric: true }))
  .map(([, src]) => src);

const SLIDE_INTERVAL_MS = 6500;

export const HomeBanner: React.FC<HomeBannerProps> = () => {
  const slides = useMemo(() => Array.from(new Set(BANNER_IMAGES.filter(Boolean))), []);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const safeActiveIndex = slides.length > 0 ? activeIndex % slides.length : 0;

  return (
    <section
      aria-label="Giới thiệu nền tảng di sản kiến trúc 3D"
      className="relative w-full h-[350px] sm:h-[410px] lg:h-[460px] xl:h-[490px] overflow-hidden bg-gradient-to-br from-[#3A140E] via-[#26110D] to-[#1A0D0A] text-white"
    >
      {/* Các lớp ảnh nền lấy duy nhất từ thư mục `src/assets/images/banner/` */}
      {slides.map((src, idx) => {
        const isActive = idx === safeActiveIndex;
        return (
          <div
            key={src}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${
              isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0'
            }`}
          >
            <img
              src={src}
              alt=""
              className={`h-full w-full object-cover object-center ${
                isActive ? 'heritage-banner-slide-active' : ''
              }`}
            />
          </div>
        );
      })}

      {/* Lớp phủ tối dịu ở đáy và góc phải dưới để nổi bật chữ giới thiệu, giữ đỉnh ảnh tự nhiên cho gradient Header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#160C08]/72 via-transparent to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-tl from-[#1B0C08]/78 via-[#1B0C08]/25 to-transparent"
      />

      {/* Phần chữ giới thiệu đặt sát góc dưới bên phải, giới hạn độ dài dòng chuẩn 55–65 ký tự/dòng */}
      <div className="relative z-10 h-full w-full px-4 sm:px-6 lg:px-8 pt-16 pb-10 sm:pb-11 md:pb-12 flex flex-col justify-end items-end">
        <div className="max-w-[390px] sm:max-w-[410px] text-right space-y-1.5">
          <h2 className="font-display text-base sm:text-lg md:text-[20px] font-bold leading-snug tracking-wide text-[#F7D060] text-balance drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            KHÁM PHÁ DI SẢN KIẾN TRÚC LỊCH SỬ
          </h2>
          <p className="ml-auto max-w-[56ch] text-[12px] sm:text-xs md:text-[13px] text-white/95 leading-[1.68] tracking-[0.01em] text-pretty drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
            Nền tảng giới thiệu, trưng bày và lưu trữ các công trình kiến trúc lịch sử được số hóa
            từ thực tế bằng công nghệ quét laser 3D, hỗ trợ quan sát cấu trúc không gian và tra cứu
            thông tin di sản trực quan.
          </p>
        </div>
      </div>

      {/* Dải vệt mực thư pháp mềm tự nhiên ở mép dưới Banner, trùng màu nền giấy #EAE2D3 bên dưới */}
      <svg
        viewBox="0 0 1440 44"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none select-none absolute -bottom-px inset-x-0 w-full h-6 sm:h-7 md:h-8 z-20 block"
      >
        {/* Các vệt mực mảnh kéo ngang mềm phía trên đường mép chính */}
        <path
          d="M24 18 C110 15.5 215 17 318 15.2 C230 18.8 118 19.2 24 18 Z
             M475 16.5 C590 13.8 725 15.6 848 13.8 C740 17.5 595 17.8 475 16.5 Z
             M1010 15.2 C1135 12.8 1275 14.5 1412 12.6 C1295 16.4 1140 16.8 1010 15.2 Z"
          fill="#EAE2D3"
          opacity="0.72"
        />
        {/* Dải nét cọ mực mỏng thứ hai tạo khe hở tự nhiên */}
        <path
          d="M0 22.5 C160 19.5 310 22.8 480 20.2 C660 17.6 820 21.8 1010 19.4 C1180 17.4 1320 20.5 1440 18.8
             L1440 23.2 C1310 24.4 1170 21.8 1005 23.6 C815 25.5 655 22 475 24.1 C305 25.8 155 23.2 0 25.2 Z"
          fill="#EAE2D3"
          opacity="0.92"
        />
        {/* Dải vệt mực chính uốn lượn mềm liền mạch xuống nền giấy #EAE2D3 */}
        <path
          d="M0 26.5 C95 23.8 185 27.6 290 25.2 C395 22.8 490 26.8 605 24.4 C720 22 835 26.4 955 24
             C1075 21.6 1185 25.8 1300 23.6 C1365 22.4 1405 23.8 1440 22.8
             L1440 44 L0 44 Z"
          fill="#EAE2D3"
        />
      </svg>
    </section>
  );
};
