import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CurvedFeatureNav } from '../components/details/features/CurvedFeatureNav';
import { FeaturePlaceholder } from '../components/details/features/FeaturePlaceholder';
import { ImageGallery } from '../components/details/features/ImageGallery';
import { IntroductionFeature } from '../components/details/features/IntroductionFeature';
import { Model3DFeature } from '../components/details/features/Model3DFeature';
import { VideoFeature } from '../components/details/features/VideoFeature';
import { DetailFeatureId } from '../components/details/features/types';
import { HomeHeader } from '../components/home/HomeHeader';
import { getBuildingById } from '../data/buildings';

interface BuildingDetailPageProps {
  buildingId: string;
  onNavigateHome: () => void;
  onOpenViewer3D: (buildingId?: string) => void;
}

const HUE_CITADEL_WATERMARK = '/src/assets/images/hue_imperial_citadel.jpg';

export const BuildingDetailPage: React.FC<BuildingDetailPageProps> = ({
  buildingId,
  onNavigateHome,
  onOpenViewer3D,
}) => {
  const [activeFeature, setActiveFeature] = useState<DetailFeatureId>('introduction');
  const [showHueWatermark, setShowHueWatermark] = useState(true);
  const [rightOverlayHost, setRightOverlayHost] = useState<HTMLDivElement | null>(null);
  const pageScrollRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLElement>(null);
  const building = getBuildingById(buildingId);

  // Tự động chọn chức năng "Giới thiệu" mỗi khi mở một công trình mới
  useEffect(() => {
    setActiveFeature('introduction');
  }, [buildingId]);

  useEffect(() => {
    pageScrollRef.current?.scrollTo({ top: 0 });
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [buildingId, activeFeature]);

  const renderFeatureContent = () => {
    if (!building) return null;

    switch (activeFeature) {
      case 'introduction':
        return (
          <IntroductionFeature
            building={building}
            modalContainer={rightOverlayHost}
          />
        );
      case 'model3d':
        return (
          <Model3DFeature
            building={building}
            onOpenFullscreenViewer={() => onOpenViewer3D(building.id)}
          />
        );
      case 'images':
        return <ImageGallery building={building} />;
      case 'video':
        return <VideoFeature building={building} />;
      case 'research':
      case 'documents':
        return (
          <FeaturePlaceholder
            featureId={activeFeature}
            buildingName={building.name}
          />
        );
    }
  };

  return (
    <div
      ref={pageScrollRef}
      className="h-screen w-screen overflow-y-auto lg:overflow-hidden overflow-x-hidden heritage-scroll bg-[#FAF4EA] text-[#2D221A] flex flex-col relative"
    >
      {/* Header dùng chung với Trang chủ, bổ sung breadcrumb bên phải */}
      <HomeHeader
        onNavigateHome={onNavigateHome}
        breadcrumbCurrent="Chi tiết công trình"
      />

      {!building ? (
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <section className="w-full max-w-lg rounded-xl bg-[#FCF8F1] border border-[#E2D4BC] p-8 text-center space-y-4 shadow-sm">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#8A1414]">
              Không tìm thấy công trình
            </h2>
            <p className="text-sm text-[#574A3E] leading-relaxed">
              Mã công trình <span className="font-mono-tabular font-medium">{buildingId}</span>{' '}
              không tồn tại trong danh sách hiện có. Vui lòng quay lại Trang chủ để chọn công trình
              khác.
            </p>
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#7A0C0C] hover:bg-[#941212] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Quay lại Trang chủ</span>
            </button>
          </section>
        </main>
      ) : (
        <div className="relative flex-1 min-h-0 w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:overflow-hidden">
          {/* Hình ảnh Cố đô Huế hòa trộn nền kem ở góc dưới bên trái (desktop) */}
          {showHueWatermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none hidden lg:block fixed bottom-0 left-0 w-[310px] xl:w-[340px] z-0 overflow-hidden"
              style={{
                WebkitMaskImage:
                  'linear-gradient(to top, rgba(0, 0, 0, 1) 55%, rgba(0, 0, 0, 0) 100%)',
                maskImage:
                  'linear-gradient(to top, rgba(0, 0, 0, 1) 55%, rgba(0, 0, 0, 0) 100%)',
              }}
            >
              <img
                src={HUE_CITADEL_WATERMARK}
                alt=""
                onError={() => setShowHueWatermark(false)}
                className="w-full h-auto block mix-blend-multiply opacity-[0.28] contrast-[1.06] saturate-[0.88]"
                style={{
                  WebkitMaskImage:
                    'linear-gradient(to right, rgba(0, 0, 0, 1) 66%, rgba(0, 0, 0, 0) 100%)',
                  maskImage:
                    'linear-gradient(to right, rgba(0, 0, 0, 1) 66%, rgba(0, 0, 0, 0) 100%)',
                }}
              />
            </div>
          )}

          {/* Hoa văn mây cuộn truyền thống mờ ở góc dưới bên phải (desktop) */}
          <svg
            viewBox="0 0 360 220"
            className="pointer-events-none select-none hidden lg:block fixed bottom-0 right-0 w-[300px] xl:w-[340px] h-auto text-[#C6A269] opacity-[0.24] z-0"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="heritage-cloud-grad" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#DFC69B" stopOpacity="0.15" />
                <stop offset="55%" stopColor="#C9A263" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#B88E4D" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            {/* Lớp nền mây mềm */}
            <path
              d="M42 220C48 194 74 176 106 180C114 152 146 136 178 144C194 114 232 98 266 112C282 78 320 62 360 72V220H42Z"
              fill="url(#heritage-cloud-grad)"
              opacity="0.35"
            />
            {/* Các đường nét mây cuộn truyền thống kiểu cổ */}
            <path
              d="M78 218C86 196 110 184 134 190C148 193 154 205 144 212C136 218 124 212 126 203"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M124 188C136 160 168 146 198 154C214 158 220 174 208 183C198 190 184 183 188 172C191 164 202 164 204 172"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M196 152C208 118 244 102 278 112C296 118 304 136 290 148C278 158 260 150 264 136C268 126 280 126 283 135"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M276 110C290 80 322 66 356 76"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M238 218C246 194 274 178 302 184C318 188 324 202 312 211C302 218 288 210 292 200"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M298 182C312 156 336 144 360 148"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Nét hoa văn sóng cuộn nhẹ phụ trợ */}
            <path
              d="M156 214C178 202 206 196 232 202"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M224 146C240 132 254 128 268 130"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>

          {/* Khu vực bên trái (~20%): Thanh điều hướng chức năng cố định theo hình vòng cung */}
          <CurvedFeatureNav
            activeFeature={activeFeature}
            onSelectFeature={setActiveFeature}
          />

          {/* Khu vực bên phải (~80%): Vùng nội dung cuộn độc lập khi cuộn chuột trên Desktop */}
          <div className="relative z-10 flex-1 min-w-0 lg:h-full flex flex-col">
            <main
              ref={contentScrollRef}
              className={
                activeFeature === 'model3d' || activeFeature === 'images'
                  ? 'relative flex-1 min-h-0 lg:h-full lg:overflow-hidden px-3 sm:px-5 lg:pl-2 lg:pr-6 py-3 sm:py-4'
                  : 'relative flex-1 min-h-0 lg:h-full lg:overflow-y-auto heritage-scroll px-4 sm:px-6 lg:pl-4 lg:pr-10 xl:pr-12 py-6 sm:py-8'
              }
            >
              {renderFeatureContent()}
            </main>

            {/* Vùng neo overlay cố định theo khung hiển thị bên phải (không lệch khi cuộn trang) */}
            <div
              ref={setRightOverlayHost}
              className="pointer-events-none absolute inset-0 z-30"
            />
          </div>
        </div>
      )}
    </div>
  );
};
