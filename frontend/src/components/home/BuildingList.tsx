import React from 'react';
import { Info, Landmark } from 'lucide-react';
import { BuildingItem } from '../../data/buildings';
import { BuildingCard } from './BuildingCard';

interface BuildingListProps {
  buildings: BuildingItem[];
  onSelectBuilding: (buildingId: string) => void;
}

export const BuildingList: React.FC<BuildingListProps> = ({
  buildings,
  onSelectBuilding,
}) => {
  return (
    <section
      id="building-gallery"
      aria-labelledby="building-list-heading"
      className="relative flex-1 bg-[#EAE2D3] text-[#2A221B] pt-7 sm:pt-8 lg:pt-9 pb-12 sm:pb-14"
    >
      {/* Họa tiết nền nhẹ gợi nhớ bề mặt giấy cổ & kiến trúc truyền thống */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #6B4D2B 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Tiêu đề khu vực danh sách công trình */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-7 border-b border-[#D2C6B0]">
          <div className="space-y-1.5">
            {/* <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8E1616]">
              <Landmark className="w-4 h-4" aria-hidden="true" />
              <span>Bộ sưu tập số hóa 3D</span>
            </div> */}
            <h2
              id="building-list-heading"
              className="font-script text-3xl sm:text-4xl lg:text-[55px] font-bold text-[#8A1414] tracking-normal leading-tight"
            >
              Các công trình kiến trúc lịch sử
            </h2>
            <p className="text-sm text-[#574D40] max-w-[62ch] leading-relaxed text-pretty">
              Lựa chọn một công trình bên dưới để chuyển sang trang chi tiết và khám phá thông tin
              kiến trúc được số hóa bằng công nghệ quét laser 3D.
            </p>
          </div>

          {/* <div className="inline-flex items-start gap-2 px-3.5 py-2 rounded-md bg-[#F7F2E7] border border-[#D8CEBC] text-xs text-[#5C5042] max-w-sm shrink-0">
            <Info className="w-4 h-4 text-[#9A6E32] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Lưu ý:</strong> Danh sách hiện hiển thị dữ liệu mẫu minh họa ({buildings.length}{' '}
              công trình) phục vụ giai đoạn xây dựng giao diện.
            </span>
          </div> */}
        </div>

        {/* Lưới thẻ công trình responsive: Mobile 1-2 cột, Tablet 2 cột, Desktop 3-4 cột */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
          {buildings.map((building) => (
            <BuildingCard
              key={building.id}
              building={building}
              onSelect={onSelectBuilding}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
