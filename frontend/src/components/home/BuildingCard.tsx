import React from 'react';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { BuildingItem } from '../../data/buildings';

interface BuildingCardProps {
  building: BuildingItem;
  onSelect: (buildingId: string) => void;
}

export const BuildingCard: React.FC<BuildingCardProps> = ({ building, onSelect }) => {
  return (
    <button
      type="button"
      onClick={() => onSelect(building.id)}
      className="group w-full text-left bg-[#FAF7F0] rounded-lg border border-[#D8CEBC] overflow-hidden shadow-sm hover:-translate-y-1 hover:shadow-xl hover:border-[#9E1B1B]/50 transition-all duration-300 flex flex-col cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B1B]"
    >
      {/* Khung ảnh đại diện công trình */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#2C241E]">
        <img
          src={building.thumbnail}
          alt={building.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 group-hover:opacity-50 transition-opacity"
          aria-hidden="true"
        />

        {building.architectureTag && (
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-[#1E1712]/75 backdrop-blur-xs text-[11px] font-medium text-[#F6E6C2] border border-[#E5B85C]/30">
            {building.architectureTag}
          </span>
        )}

        {/* {building.isSampleData && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#7A0C0C]/85 text-[10px] font-semibold uppercase tracking-wider text-[#F9DF92] border border-[#E5B85C]/40">
            Mẫu minh họa
          </span>
        )} */}
      </div>

      {/* Nội dung thông tin tổng quan */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-2.5">
        <h3 className="text-[15px] sm:text-base font-bold uppercase tracking-wide text-[#A61C1C] group-hover:text-[#7A0C0C] transition-colors leading-snug">
          {building.name}
        </h3>

        <div className="space-y-1 text-xs text-[#5B5246]">
          <div className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#9A6E32] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{building.location}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#9A6E32] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{building.period}</span>
          </div>
        </div>

        <p className="text-[13px] text-[#423B32] leading-relaxed line-clamp-3 mt-0.5">
          {building.description}
        </p>

        <div className="mt-auto pt-3 border-t border-[#E6DEC9] flex items-center justify-between text-xs font-semibold text-[#8C1616]">
          <span>Khám phá công trình 3D</span>
          <ArrowRight
            className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </div>
    </button>
  );
};
