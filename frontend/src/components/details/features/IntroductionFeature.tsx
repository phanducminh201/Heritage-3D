import React, { useEffect, useState } from 'react';
import { Calendar, Landmark, MapPin } from 'lucide-react';
import { BuildingItem } from '../../../data/buildings';
import { getBuildingLocationVideoUrl } from '../../../services/videoApi';
import { LocationVideoModal } from './LocationVideoModal';

interface IntroductionFeatureProps {
  building: BuildingItem;
  modalContainer?: HTMLElement | null;
}

export const IntroductionFeature: React.FC<IntroductionFeatureProps> = ({
  building,
  modalContainer,
}) => {
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Đóng popup vị trí nếu người dùng chuyển sang công trình khác
  useEffect(() => {
    setIsLocationModalOpen(false);
  }, [building.id]);

  const locationVideoUrl = getBuildingLocationVideoUrl(building.id);
  const badgeLabel = building.featured
    ? 'CÔNG TRÌNH NỔI BẬT'
    : (building.architectureTag || 'CÔNG TRÌNH DI SẢN').toUpperCase();

  const architecturalPhase =
    building.architecturalPhase || building.architectureTag || 'Kiến trúc lịch sử';

  const heritageValueText =
    building.heritageValue ||
    'Dữ liệu giá trị di sản đang được cập nhật cho công trình này để phục vụ công tác bảo tồn và trưng bày số.';

  return (
    <article className="w-full max-w-5xl mx-auto space-y-6 pb-8">
      {/* 7.1. Ảnh công trình góc vuông sắc nét kèm hiệu ứng đổ bóng sâu */}
      <figure className="heritage-gallery-fade group relative w-full overflow-hidden rounded-none bg-[#2C241E] shadow-[0_22px_50px_-10px_rgba(45,24,10,0.42),0_10px_22px_-6px_rgba(45,24,10,0.26)] hover:shadow-[0_28px_60px_-10px_rgba(68,18,12,0.48),0_12px_26px_-6px_rgba(45,24,10,0.3)] transition-shadow duration-500">
        <div className="relative aspect-[16/9] sm:aspect-[16/8.2] max-h-[440px] w-full overflow-hidden">
          <img
            src={building.thumbnail}
            alt={building.name}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />

          {/* Lớp chuyển sáng nhẹ ở chân ảnh tạo chiều sâu tự nhiên */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#24130D]/45 via-transparent to-transparent opacity-75 group-hover:opacity-60 transition-opacity duration-500"
          />

          {/* Nhãn chú thích nhỏ trong suốt góc dưới phải */}
          <figcaption className="pointer-events-none absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#24130D]/65 backdrop-blur-xs border border-[#E5C687]/45 text-[11px] sm:text-xs font-medium text-[#FAF0DF] tracking-wide shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
            {building.name}
            {building.architectureTag ? ` · ${building.architectureTag}` : ''}
          </figcaption>
        </div>
      </figure>

      {/* 7.2. Thông tin công trình */}
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#EFE0C3] border border-[#DFC496] text-[#7A1E14] text-xs font-bold uppercase tracking-[0.08em]">
            <Landmark className="w-3.5 h-3.5 text-[#8E1616] shrink-0" aria-hidden="true" />
            <span>{badgeLabel}</span>
          </span>

          {building.isSampleData && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#F7F0E3] border border-[#E2D4BC] text-[#7A5926] text-[11px] font-medium">
              Dữ liệu mẫu minh họa
            </span>
          )}
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8A1414] leading-tight tracking-normal">
          {building.name}
        </h2>

        {/* Hàng thông tin phụ: Địa điểm · Niên đại · Giai đoạn kiến trúc */}
        <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-sm text-[#4F4337]">
          <div className="relative group/location inline-flex items-center">
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              aria-label={`Xem vị trí của công trình ${building.name}`}
              aria-describedby={`location-tooltip-${building.id}`}
              aria-haspopup="dialog"
              aria-expanded={isLocationModalOpen}
              className="inline-flex items-center gap-1.5 text-left text-[#4F4337] hover:text-[#8A1414] focus-visible:outline-none focus-visible:text-[#8A1414] transition-colors duration-200 cursor-pointer"
            >
              <MapPin
                className="w-4 h-4 text-[#A87635] group-hover/location:text-[#8A1414] group-hover/location:scale-110 transition-all duration-200 shrink-0"
                aria-hidden="true"
              />
              <span className="underline decoration-transparent group-hover/location:decoration-[#C89B49]/80 underline-offset-4 transition-colors duration-200">
                {building.location}
              </span>
            </button>

            <span
              id={`location-tooltip-${building.id}`}
              role="tooltip"
              className="pointer-events-none absolute left-0 bottom-full mb-2 z-20 whitespace-nowrap rounded-md bg-[#2A1710]/95 border border-[#D8B46E]/55 px-2.5 py-1 text-[11px] font-medium text-[#FAF1E2] shadow-md opacity-0 translate-y-1 group-hover/location:opacity-100 group-hover/location:translate-y-0 group-focus-within/location:opacity-100 group-focus-within/location:translate-y-0 transition-all duration-200"
            >
              Xem vị trí của công trình
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[#D9C7AA]" aria-hidden="true" />

          <div className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#A87635] shrink-0" aria-hidden="true" />
            <span>{building.period}</span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[#D9C7AA]" aria-hidden="true" />

          <div className="inline-flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-[#A87635] shrink-0" aria-hidden="true" />
            <span>{architecturalPhase}</span>
          </div>
        </div>
      </header>

      {/* 7.3. Đường phân cách trang trí màu vàng đồng */}
      <div className="flex items-center gap-3 py-1" aria-hidden="true">
        <div className="h-px flex-1 bg-gradient-to-r from-[#D5B26E]/30 via-[#C89B49] to-[#C89B49]" />
        <div className="flex items-center gap-1.5 text-[#C1903B]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D2A75A]/80" />
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
            <path d="M8 1L15 8L8 15L1 8L8 1Z" />
          </svg>
          <span className="w-1.5 h-1.5 rounded-full bg-[#D2A75A]/80" />
        </div>
        <div className="h-px flex-1 bg-gradient-to-l from-[#D5B26E]/30 via-[#C89B49] to-[#C89B49]" />
      </div>

      {/* Đoạn giới thiệu tổng quan */}
      <section aria-label="Giới thiệu công trình" className="max-w-4xl">
        <p className="text-[15px] sm:text-base text-[#362B23] leading-[1.85]">
          {building.description}
        </p>
      </section>

      {/* 7.4. Khu vực giá trị di sản */}
      <section
        aria-labelledby="heritage-value-heading"
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#F4E9D6] via-[#F7EFE0] to-[#F2E5CE] border border-[#E6D4B6] px-5 py-5 sm:px-6 sm:py-6 shadow-xs"
      >
        {/* Họa tiết mây cổ mờ trang trí góc phải dưới */}
        <svg
          viewBox="0 0 220 110"
          className="pointer-events-none absolute -right-4 -bottom-4 w-48 h-24 text-[#C69B53] opacity-[0.18]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M25 95C25 76 42 64 62 68C68 50 88 42 106 48C118 32 146 30 162 46C178 40 202 52 204 74C214 78 216 92 204 98H25Z" />
          <path d="M55 95C58 82 72 76 86 80C94 68 112 64 126 72C138 62 160 66 168 82" />
        </svg>

        <div className="relative flex items-start gap-4 sm:gap-5">
          {/* Biểu tượng bông hoa 8 cánh truyền thống theo mẫu */}
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 80 80"
              className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-[0_1px_1px_rgba(181,130,55,0.18)]"
              fill="none"
            >
              <defs>
                <radialGradient id="heritage-lotus-fill" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#FFFBF2" />
                  <stop offset="72%" stopColor="#F8E7CA" />
                  <stop offset="100%" stopColor="#EED1A2" />
                </radialGradient>
              </defs>

              {/* 4 cánh phụ chéo (nằm phía sau 4 cánh chính, bo vai vuông nhẹ đặc trưng mẫu) */}
              {[45, 135, 225, 315].map((angle) => (
                <g key={angle} transform={`rotate(${angle} 40 40)`}>
                  <path
                    d="M40 32 C31 28 29 19 32 13 C35.5 11.8 38 11.2 40 9.5 C42 11.2 44.5 11.8 48 13 C51 19 49 28 40 32 Z"
                    fill="url(#heritage-lotus-fill)"
                    stroke="#C68934"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <circle cx="40" cy="21" r="1.4" fill="#C68934" />
                </g>
              ))}

              {/* 4 cánh chính thẳng đứng & ngang (nổi phía trước, mũi nhọn mềm kiểu cánh sen) */}
              {[0, 90, 180, 270].map((angle) => (
                <g key={angle} transform={`rotate(${angle} 40 40)`}>
                  <path
                    d="M40 33 C32.5 27 30 19 33 13 C35.2 9.4 37.8 7 40 4.5 C42.2 7 44.8 9.4 47 13 C50 19 47.5 27 40 33 Z"
                    fill="url(#heritage-lotus-fill)"
                    stroke="#C68934"
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M40 28.5 V18.5"
                    stroke="#C68934"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </g>
              ))}

              {/* Nhụy hoa hai vòng đồng tâm ở chính giữa */}
              <circle
                cx="40"
                cy="40"
                r="8.2"
                fill="#FAF0DC"
                stroke="#C68934"
                strokeWidth="2.2"
              />
              <circle
                cx="40"
                cy="40"
                r="4.2"
                fill="#FFF9EE"
                stroke="#C68934"
                strokeWidth="1.9"
              />
            </svg>
          </div>

          <div className="space-y-1.5 min-w-0">
            <h3
              id="heritage-value-heading"
              className="text-base sm:text-[17px] font-bold text-[#8A1414]"
            >
              Giá trị di sản
            </h3>
            <p className="text-sm sm:text-[15px] text-[#44372D] leading-relaxed">
              {heritageValueText}
            </p>
          </div>
        </div>
      </section>
      {/* Popup phát video vị trí và tọa độ công trình */}
      <LocationVideoModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        videoUrl={locationVideoUrl}
        buildingName={building.name}
        posterUrl={building.thumbnail}
        portalContainer={modalContainer}
      />
    </article>
  );
};
