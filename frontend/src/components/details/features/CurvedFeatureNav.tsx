import React from 'react';
import { BookOpen, Box, CirclePlay, FileText, Image, Info } from 'lucide-react';
import { DETAIL_FEATURES, DetailFeatureId } from './types';

interface CurvedFeatureNavProps {
  activeFeature: DetailFeatureId;
  onSelectFeature: (featureId: DetailFeatureId) => void;
}

function renderFeatureIcon(featureId: DetailFeatureId, className: string) {
  switch (featureId) {
    case 'introduction':
      return <Info className={className} aria-hidden="true" />;
    case 'images':
      return <Image className={className} aria-hidden="true" />;
    case 'video':
      return <CirclePlay className={className} aria-hidden="true" />;
    case 'research':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'documents':
      return <FileText className={className} aria-hidden="true" />;
    case 'model3d':
      return <Box className={className} aria-hidden="true" />;
  }
}

export const CurvedFeatureNav: React.FC<CurvedFeatureNavProps> = ({
  activeFeature,
  onSelectFeature,
}) => {
  return (
    <>
      {/* Thanh điều hướng gọn cho Mobile / Tablet (< lg) */}
      <nav
        aria-label="Điều hướng chức năng công trình"
        className="lg:hidden sticky top-0 z-20 w-full bg-[#F7F0E3]/95 backdrop-blur-xs border-b border-[#E3D4BC] px-3 sm:px-5 py-2.5"
      >
        <div className="flex items-center gap-2 overflow-x-auto heritage-scroll pb-0.5">
          {DETAIL_FEATURES.map((feature) => {
            const isActive = activeFeature === feature.id;
            return (
              <button
                key={feature.id}
                type="button"
                onClick={() => onSelectFeature(feature.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-300 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1414] ${
                  isActive
                    ? 'bg-gradient-to-r from-[#8E1111] via-[#A61919] to-[#7D0C0C] text-white font-semibold shadow-md border border-[#E5B85C]/70'
                    : 'bg-[#FCF8F1] text-[#3A2B22] border border-[#DEC9A4] hover:bg-[#961414] hover:text-white hover:border-[#E5B85C]/60'
                }`}
              >
                {renderFeatureIcon(feature.id, 'w-4 h-4 shrink-0')}
                <span>{feature.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Thanh điều hướng cố định bố cục hình vòng cung trên Desktop (lg+, ~20% chiều rộng) */}
      <aside
        aria-label="Điều hướng chức năng công trình"
        className="hidden lg:flex lg:w-[22%] xl:w-[20%] lg:min-w-[256px] lg:max-w-[300px] lg:h-full shrink-0 flex-col justify-start pt-12 xl:pt-14 pb-10 pl-2 xl:pl-3 pr-2 relative z-10 select-none overflow-visible"
      >
        {/* Vùng chứa cố định theo lưới 6 nút (mỗi nút cao 56px, cách nhau 24px) */}
        <div className="relative flex flex-col gap-6">
          {/* Đường cong mảnh vàng đồng bo tròn nối qua đúng tâm 6 vòng tròn icon và mờ dần ở 2 đầu */}
          <svg
            viewBox="0 0 160 596"
            className="pointer-events-none absolute -top-[70px] left-0 w-[160px] h-[596px] z-0 overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="heritage-arc-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C49E6B" stopOpacity="0" />
                <stop offset="14%" stopColor="#C49E6B" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#BA8F56" stopOpacity="0.82" />
                <stop offset="86%" stopColor="#C49E6B" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#C49E6B" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 0 0 Q 160 298 0 596"
              stroke="url(#heritage-arc-fade)"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </svg>

          {DETAIL_FEATURES.map((feature) => {
            const isActive = activeFeature === feature.id;

            return (
              <div
                key={feature.id}
                style={{ marginLeft: `${feature.arcOffsetPx}px` }}
                className="relative z-10 h-[56px] flex items-center"
              >
                <button
                  type="button"
                  onClick={() => onSelectFeature(feature.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative inline-flex items-center gap-3 pr-5 pl-1.5 py-1.5 h-[56px] rounded-full min-w-[174px] text-left border transition-all duration-300 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1414] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF4EA] ${
                    isActive
                      ? 'translate-x-1.5 bg-gradient-to-r from-[#8D1111] via-[#A91A1A] to-[#7B0C0C] border-[#E5B85C]/70 shadow-[0_0_24px_rgba(168,22,22,0.44),0_8px_20px_-4px_rgba(122,12,12,0.4)]'
                      : 'translate-x-0 bg-transparent border-transparent hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#961414] hover:via-[#AE1C1C] hover:to-[#7F0D0D] hover:border-[#E5B85C]/65 hover:shadow-[0_0_22px_rgba(168,22,22,0.36),0_8px_18px_-4px_rgba(122,12,12,0.32)]'
                  }`}
                >
                  {/* Điểm nhấn tròn đỏ bên rìa trái của nút đang chọn / hover như ảnh mẫu */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#C92222] shadow-[0_0_8px_rgba(201,34,34,0.8)] transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-95'
                    }`}
                  />

                  {/* Vòng tròn biểu tượng kèm 2 lớp sóng gợn phát sáng nhẹ khi rê chuột */}
                  <span className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="heritage-nav-ripple absolute inset-0 rounded-full border-2 border-[#D43333]/70 bg-[#C92222]/15 shadow-[0_0_14px_rgba(196,34,34,0.45)]"
                    />
                    <span
                      aria-hidden="true"
                      className="heritage-nav-ripple heritage-nav-ripple-delayed absolute inset-0 rounded-full border border-[#E5B85C]/80"
                    />
                    <span
                      className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ease-out ${
                        isActive
                          ? 'bg-[#6B0909] border-2 border-[#FAF3E6] text-white shadow-[0_0_12px_rgba(250,243,230,0.45)]'
                          : 'bg-[#FCF8F1] border border-[#DEC9A4] text-[#3A2B22] shadow-xs group-hover:bg-[#6B0909] group-hover:border-2 group-hover:border-[#FAF3E6] group-hover:text-white group-hover:shadow-[0_0_12px_rgba(250,243,230,0.4)]'
                      }`}
                    >
                      {renderFeatureIcon(feature.id, 'w-5 h-5')}
                    </span>
                  </span>

                  {/* Tên chức năng */}
                  <span
                    className={`text-[15px] tracking-wide whitespace-nowrap transition-colors duration-300 ${
                      isActive
                        ? 'text-white font-semibold'
                        : 'text-[#36281F] font-medium group-hover:text-white'
                    }`}
                  >
                    {feature.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
};
