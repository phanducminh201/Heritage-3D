import React, { useCallback, useRef, useState } from 'react';
import { ArrowUp, Copyright } from 'lucide-react';
import { BuildingList } from '../components/home/BuildingList';
import { HomeBanner } from '../components/home/HomeBanner';
import { HomeHeader } from '../components/home/HomeHeader';
import { BUILDINGS, FEATURED_BUILDING } from '../data/buildings';

interface HomePageProps {
  onSelectBuilding: (buildingId: string) => void;
  onNavigateHome: () => void;
  onOpenViewer3D: () => void;
}

const BANNER_BACKGROUND_IMAGE = '/src/assets/images/ref_timber_truss_1797266691238.jpg';

/**
 * Đường dẫn 2 logo đơn vị hiển thị ở Footer (theo thứ tự: Đại học Huế -> Trường Kỹ thuật & Công nghệ).
 * Bạn chỉ cần đặt file ảnh vào `src/assets/images/` đúng tên bên dưới hoặc cập nhật tên file tại đây.
 */
const FOOTER_LOGOS = {
  hueUniversity: '/src/assets/images/logo_dai_hoc_hue.png',
  huetSchool: '/src/assets/images/logo_truong_ktcn.png',
} as const;

export const HomePage: React.FC<HomePageProps> = ({
  onSelectBuilding,
  onNavigateHome,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hueLogoError, setHueLogoError] = useState(false);
  const [schoolLogoError, setSchoolLogoError] = useState(false);
  const [isHeaderSolid, setIsHeaderSolid] = useState(false);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = e.currentTarget.scrollTop;
    setIsHeaderSolid((prev) => {
      const next = scrollTop > 260;
      return prev === next ? prev : next;
    });
  }, []);

  const handleScrollToList = useCallback(() => {
    const galleryEl = document.getElementById('building-gallery');
    galleryEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleScrollToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="h-screen w-screen overflow-y-auto overflow-x-hidden heritage-scroll bg-[#EAE2D3] text-[#2A221B] flex flex-col"
    >
      <HomeHeader
        onNavigateHome={onNavigateHome}
        overlayMode={isHeaderSolid ? 'solid' : 'transparent'}
      />

      <main className="flex-1 flex flex-col -mt-16">
        <HomeBanner
          featuredBuilding={FEATURED_BUILDING}
          backgroundImage={BANNER_BACKGROUND_IMAGE}
          onSelectBuilding={onSelectBuilding}
          onScrollToList={handleScrollToList}
        />

        <BuildingList
          buildings={BUILDINGS}
          onSelectBuilding={onSelectBuilding}
        />
      </main>

      <footer className="bg-[#5A0808] text-[#EFE5D1] border-t border-[#D9AF52]/35 shrink-0">
        <div className="w-full pl-5 sm:pl-8 pr-3 sm:pr-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Bản quyền bên trái */}
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-[#F4E6CC]/95 font-medium text-center sm:text-left">
            <Copyright className="w-3.5 h-3.5 text-[#E5B85C] shrink-0" aria-hidden="true" />
            <span>2026 Trường Kỹ thuật &amp; Công nghệ - Đại học Huế</span>
          </div>

          {/* Cụm bên phải: Logo Đại học Huế -> Logo Trường -> Nút mũi tên lên đầu trang sát mép phải */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Logo Đại học Huế */}
            <div
              title="Đại học Huế"
              className="h-10 w-10 rounded-full bg-white/95 border border-[#E5B85C]/60 p-1 flex items-center justify-center overflow-hidden shadow-xs shrink-0"
            >
              {!hueLogoError ? (
                <img
                  src={FOOTER_LOGOS.hueUniversity}
                  alt="Logo Đại học Huế"
                  onError={() => setHueLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[9px] font-bold text-[#7A0C0C] text-center leading-tight">
                  ĐH Huế
                </span>
              )}
            </div>

            {/* Logo Trường Kỹ thuật & Công nghệ */}
            <div
              title="Trường Kỹ thuật & Công nghệ - Đại học Huế"
              className="h-10 w-10 rounded-full bg-white/95 border border-[#E5B85C]/60 p-1 flex items-center justify-center overflow-hidden shadow-xs shrink-0"
            >
              {!schoolLogoError ? (
                <img
                  src={FOOTER_LOGOS.huetSchool}
                  alt="Logo Trường Kỹ thuật & Công nghệ - Đại học Huế"
                  onError={() => setSchoolLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[9px] font-bold text-[#7A0C0C] text-center leading-tight">
                  HUET
                </span>
              )}
            </div>

            <span className="h-6 w-px bg-[#E5B85C]/30 mx-0.5" aria-hidden="true" />

            {/* Nút mũi tên cuộn lên đầu trang tối giản, đặt sát mép phải */}
            <button
              type="button"
              onClick={handleScrollToTop}
              aria-label="Cuộn lên đầu trang"
              title="Lên đầu trang"
              className="w-9 h-9 rounded-full border border-[#E5B85C]/55 bg-[#700B0B]/70 hover:bg-[#8E1414] hover:border-[#F7D774] hover:-translate-y-0.5 text-[#F7E3B5] hover:text-white flex items-center justify-center transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
