import React from 'react';
import { Building2, Compass, Landmark, ShieldCheck } from 'lucide-react';
import { GalleryCategoryId, GalleryCategoryInfo } from '../../../../services/imageApi';

interface GalleryCategoriesProps {
  categories: GalleryCategoryInfo[];
  activeCategory: GalleryCategoryId;
  onSelectCategory: (categoryId: GalleryCategoryId) => void;
}

function renderCategoryIcon(categoryId: GalleryCategoryId, className: string) {
  switch (categoryId) {
    case 'overview':
      return <Landmark className={className} aria-hidden="true" />;
    case 'interior':
      return <Building2 className={className} aria-hidden="true" />;
    case 'details':
      return <Compass className={className} aria-hidden="true" />;
    case 'condition':
      return <ShieldCheck className={className} aria-hidden="true" />;
  }
}

export const GalleryCategories: React.FC<GalleryCategoriesProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Phân loại hình ảnh công trình"
      className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
    >
      {categories.map((category) => {
        const isActive = activeCategory === category.id;

        return (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectCategory(category.id)}
            className={`group relative inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-[13.5px] border transition-all duration-300 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8A1414] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF4EA] ${
              isActive
                ? 'bg-gradient-to-r from-[#8D1111] via-[#A61919] to-[#7A0C0C] text-white font-semibold border-[#E5B85C]/80 shadow-[0_6px_18px_-4px_rgba(138,16,16,0.45)]'
                : 'bg-[#FCF8F1] text-[#3E3126] font-medium border-[#DFCCA8] hover:-translate-y-0.5 hover:bg-white hover:border-[#C59B49] hover:text-[#7A0C0C] hover:shadow-sm'
            }`}
          >
            {renderCategoryIcon(
              category.id,
              `w-4 h-4 shrink-0 transition-colors duration-300 ${
                isActive ? 'text-[#F7D774]' : 'text-[#A67536] group-hover:text-[#8A1414]'
              }`
            )}
            <span className="whitespace-nowrap">{category.label}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-10 h-[2.5px] rounded-full bg-[#C89B49]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
