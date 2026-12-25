import React, { useCallback, useRef, useState } from 'react';
import { Copyright } from 'lucide-react';
import { BuildingList } from '../components/home/BuildingList';
import { HomeBanner } from '../components/home/HomeBanner';
import { HomeHeader } from '../components/home/HomeHeader';
import { BUILDINGS, FEATURED_BUILDING } from '../data/buildings';

interface HomePageProps {
  onSelectBuilding: (buildingId: string) => void;
  onNavigateHome: () => void;
  onOpenViewer3D: () => void;
}

/**
 * 2 nút logo đơn vị hiển thị ở góc phải thanh Header Trang chủ (Đại học Huế -> Trường KTCN).
 * Bạn chỉ cần điền link fanpage thật vào trường `url` bên dưới.
 */
const HEADER_PARTNER_LOGOS = [
  {
    id: 'hue-university',
    name: 'Đại học Huế',
    shortLabel: 'ĐH Huế',
    logo: '/src/assets/images/logo_dai_hoc_hue.png',
    url: 'https://hueuni.edu.vn/portal/vi/', // <-- Điền link fanpage Đại học Huế tại đây (ví dụ: 'https://www.facebook.com/...')
  },
  {
    id: 'huet-school',
    name: 'Trường Kỹ thuật & Công nghệ - Đại học Huế',
    shortLabel: 'HUET',
    logo: '/src/assets/images/logo_truong_ktcn.png',
    url: 'https://huet.hueuni.edu.vn/', // <-- Điền link fanpage Trường Kỹ thuật & Công nghệ tại đây
  },
] as const;

type SocialPlatformId = 'facebook' | 'youtube' | 'tiktok';

/**
 * 3 nút mạng xã hội ở Footer Trang chủ (Facebook, YouTube, TikTok).
 * Bạn chỉ cần điền link kênh/trang thật vào trường `url` bên dưới.
 */
const FOOTER_SOCIAL_LINKS: readonly {
  id: SocialPlatformId;
  label: string;
  url: string;
}[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=61578383701069&locale=vi_VN', // <-- Điền link Facebook tại đây
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@truongkythuatvacongnghehuet', // <-- Điền link YouTube tại đây
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    url: 'https://www.tiktok.com/@huet.xd.relax?_r=1&_t=ZS-9CR6OMBQ4zS', // <-- Điền link TikTok tại đây
  },
];

function openExternalLink(rawUrl: string): void {
  const trimmed = rawUrl.trim();
  if (!trimmed) return;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
    }
  } catch {
    // Bỏ qua nếu người dùng chưa điền URL hợp lệ
  }
}

const SocialBrandBadge: React.FC<{ platform: SocialPlatformId }> = ({ platform }) => {
  switch (platform) {
    case 'facebook':
      return (
        <svg viewBox="0 0 36 36" className="w-full h-full block" aria-hidden="true">
          <circle cx="18" cy="18" r="18" fill="#1877F2" />
          <path
            d="M24.2 22.9l.8-5.1h-4.9v-3.3c0-1.4.7-2.8 2.9-2.8h2.2V7.4s-2-.3-4-.3c-4.1 0-6.7 2.5-6.7 6.9v3.8h-4.5v5.1h4.5v12.8c.9.1 1.8.2 2.8.2s1.9-.1 2.8-.2V22.9h4.1z"
            fill="#F1E6D2"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" className="w-full h-full block" aria-hidden="true">
          <circle cx="18" cy="18" r="18" fill="#E61E1E" />
          <path
            d="M28.1 13.7a2.6 2.6 0 0 0-1.8-1.9C24.7 11.4 18 11.4 18 11.4s-6.7 0-8.3.4a2.6 2.6 0 0 0-1.8 1.9C7.5 15.3 7.5 18 7.5 18s0 2.7.4 4.3a2.6 2.6 0 0 0 1.8 1.9c1.6.4 8.3.4 8.3.4s6.7 0 8.3-.4a2.6 2.6 0 0 0 1.8-1.9c.4-1.6.4-4.3.4-4.3s0-2.7-.4-4.3z"
            fill="#F1E6D2"
          />
          <path d="M15.8 21.1V14.9L21.3 18l-5.5 3.1z" fill="#E61E1E" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 36 36" className="w-full h-full block" aria-hidden="true">
          <circle cx="18" cy="18" r="18" fill="#181514" />
          {/* Lớp lệch xanh cyan đặc trưng TikTok */}
          <path
            d="M25.6 14.3a5.5 5.5 0 0 1-3.8-1.6 5.5 5.5 0 0 1-1.6-3.7h-3.2v14.2a2.9 2.9 0 1 1-2.1-2.8v-3.4a6.2 6.2 0 1 0 5.4 6.2V16a8.8 8.8 0 0 0 5.3 1.8v-3.5z"
            fill="#25F4EE"
            transform="translate(-0.9 -0.8)"
          />
          {/* Lớp lệch hồng đỏ đặc trưng TikTok */}
          <path
            d="M25.6 14.3a5.5 5.5 0 0 1-3.8-1.6 5.5 5.5 0 0 1-1.6-3.7h-3.2v14.2a2.9 2.9 0 1 1-2.1-2.8v-3.4a6.2 6.2 0 1 0 5.4 6.2V16a8.8 8.8 0 0 0 5.3 1.8v-3.5z"
            fill="#FE2C55"
            transform="translate(0.9 0.8)"
          />
          {/* Lớp nốt nhạc màu kem dịu trung tâm */}
          <path
            d="M25.6 14.3a5.5 5.5 0 0 1-3.8-1.6 5.5 5.5 0 0 1-1.6-3.7h-3.2v14.2a2.9 2.9 0 1 1-2.1-2.8v-3.4a6.2 6.2 0 1 0 5.4 6.2V16a8.8 8.8 0 0 0 5.3 1.8v-3.5z"
            fill="#F1E6D2"
          />
        </svg>
      );
  }
};

export const HomePage: React.FC<HomePageProps> = ({
  onSelectBuilding,
  onNavigateHome,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [logoErrors, setLogoErrors] = useState<Record<string, boolean>>({});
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
        rightContent={
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {HEADER_PARTNER_LOGOS.map((partner) => (
              <button
                key={partner.id}
                type="button"
                onClick={() => openExternalLink(partner.url)}
                title={partner.name}
                aria-label={`Mở fanpage ${partner.name}`}
                className="w-10 h-10 sm:w-[42px] sm:h-[42px] rounded-full bg-white/95 border border-[#E5B85C]/75 hover:border-[#F7D774] p-1 flex items-center justify-center overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(247,215,116,0.32)] transition-all duration-200 cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
              >
                {!logoErrors[partner.id] ? (
                  <img
                    src={partner.logo}
                    alt={`Logo ${partner.name}`}
                    onError={() =>
                      setLogoErrors((prev) => ({ ...prev, [partner.id]: true }))
                    }
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[9px] font-bold text-[#7A0C0C] text-center leading-tight">
                    {partner.shortLabel}
                  </span>
                )}
              </button>
            ))}
          </div>
        }
      />

      <main className="flex-1 flex flex-col -mt-16">
        <HomeBanner
          featuredBuilding={FEATURED_BUILDING}
          onSelectBuilding={onSelectBuilding}
          onScrollToList={handleScrollToList}
        />

        <BuildingList
          buildings={BUILDINGS}
          onSelectBuilding={onSelectBuilding}
        />
      </main>

      <footer className="bg-[#5A0808] text-[#E4D3B8] border-t border-[#D9AF52]/30 shrink-0">
        <div className="w-full pl-5 sm:pl-8 pr-3 sm:pr-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Bản quyền bên trái — tông vàng sáng cùng hệ với "DI SẢN KIẾN TRÚC" (#F7D774) nhưng dịu hơn nhẹ nhàng */}
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-[#F3D88B]/90 font-medium text-center sm:text-left">
            <Copyright className="w-3.5 h-3.5 text-[#F7D774]/85 shrink-0" aria-hidden="true" />
            <span>2026 Trường Kỹ thuật &amp; Công nghệ - Đại học Huế</span>
          </div>

          {/* Cụm bên phải: 3 nút mạng xã hội tông dịu khi nghỉ, sáng rõ khi hover -> Nút mũi tên lên đầu trang */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {FOOTER_SOCIAL_LINKS.map((social) => (
              <button
                key={social.id}
                type="button"
                onClick={() => openExternalLink(social.url)}
                title={social.label}
                aria-label={`Truy cập ${social.label}`}
                className="w-9 h-9 rounded-full overflow-hidden shadow-xs ring-1 ring-[#E5C996]/25 opacity-85 saturate-[0.85] hover:opacity-100 hover:saturate-100 hover:ring-[#F5D061]/60 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
              >
                <SocialBrandBadge platform={social.id} />
              </button>
            ))}

            <span className="h-6 w-px bg-[#D9AF52]/25 mx-0.5" aria-hidden="true" />

            {/* Nút mũi tên cuộn lên đầu trang tông dịu hài hòa với footer */}
            <button
              type="button"
              onClick={handleScrollToTop}
              aria-label="Cuộn lên đầu trang"
              title="Lên đầu trang"
              className="w-9 h-9 rounded-full bg-[#E66A65]/90 hover:bg-[#F05E59] hover:-translate-y-0.5 text-[#F6EAD6] hover:text-[#FFFDF8] shadow-xs flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D061]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
                aria-hidden="true"
              >
                <path d="M12 4.2L5.8 11.4h3.9v8.4h4.6v-8.4h3.9L12 4.2z" />
              </svg>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
