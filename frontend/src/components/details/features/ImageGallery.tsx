import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Images, RefreshCw } from 'lucide-react';
import { BuildingItem } from '../../../data/buildings';
import {
  BuildingGalleryResponse,
  DEFAULT_GALLERY_CATEGORIES,
  fetchBuildingImages,
  GalleryCategoryId,
  GalleryImageItem,
  ImageApiError,
} from '../../../services/imageApi';
import { GalleryCategories } from './gallery/GalleryCategories';
import { GalleryColumns } from './gallery/GalleryColumns';
import { ImageLightbox } from './gallery/ImageLightbox';

interface ImageGalleryProps {
  building: BuildingItem;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({ building }) => {
  const [galleryData, setGalleryData] = useState<BuildingGalleryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notRegisteredMessage, setNotRegisteredMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>('overview');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadGallery = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      setNotRegisteredMessage(null);
      setLightboxIndex(null);

      try {
        const data = await fetchBuildingImages(building.id, controller.signal);
        if (cancelled) return;
        setGalleryData(data);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ImageApiError) {
          if (err.code === 'aborted') return;
          if (err.code === 'not_found') {
            setGalleryData(null);
            setNotRegisteredMessage(err.message);
          } else {
            setGalleryData(null);
            setErrorMessage(err.message);
          }
        } else {
          setGalleryData(null);
          setErrorMessage('Đã xảy ra lỗi không xác định khi tải thư viện hình ảnh.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadGallery();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [building.id, reloadToken]);

  // Đặt lại nhóm mặc định khi chuyển sang công trình khác
  useEffect(() => {
    setActiveCategory('overview');
    setLightboxIndex(null);
  }, [building.id]);

  const categories = galleryData?.categories ?? DEFAULT_GALLERY_CATEGORIES;

  const activeImages = useMemo(() => {
    if (!galleryData) return [];
    return galleryData.images.filter((img) => img.category === activeCategory);
  }, [galleryData, activeCategory]);

  const activeCategoryMeta = useMemo(
    () => categories.find((cat) => cat.id === activeCategory) ?? DEFAULT_GALLERY_CATEGORIES[0],
    [categories, activeCategory]
  );

  const displayTitle = (galleryData?.building_name || building.name).trim();

  const handleSelectCategory = useCallback((categoryId: GalleryCategoryId) => {
    setActiveCategory(categoryId);
    setLightboxIndex(null);
  }, []);

  const handleSelectImage = useCallback(
    (selected: GalleryImageItem) => {
      const idx = activeImages.findIndex((img) => img.id === selected.id);
      setLightboxIndex(idx >= 0 ? idx : 0);
    },
    [activeImages]
  );

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handleRetry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  const isLightboxOpen = lightboxIndex !== null;

  return (
    <section
      aria-label={`Thư viện hình ảnh ${displayTitle}`}
      className="relative w-full h-[calc(100vh-8rem)] lg:h-full min-h-[540px] flex flex-col overflow-hidden"
    >
      {/* Họa tiết kiến trúc truyền thống Huế trang trí nhẹ, cân đối ở hai bên khu vực nội dung */}
      <svg
        viewBox="0 0 80 420"
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:block absolute left-0 top-1/2 -translate-y-1/2 w-14 h-[72%] text-[#C59D58] opacity-[0.14] z-0"
        fill="none"
      >
        <path d="M18 16V404" stroke="currentColor" strokeWidth="1.2" />
        <path d="M26 42V378" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" />
        <path
          d="M18 68C32 68 38 78 38 92C38 106 32 116 18 116"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M18 186C36 186 44 198 44 210C44 222 36 234 18 234"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M18 304C32 304 38 314 38 328C38 342 32 352 18 352"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <circle cx="18" cy="210" r="4" fill="currentColor" />
      </svg>

      <svg
        viewBox="0 0 80 420"
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:block absolute right-0 top-1/2 -translate-y-1/2 w-14 h-[72%] text-[#C59D58] opacity-[0.14] z-0 -scale-x-100"
        fill="none"
      >
        <path d="M18 16V404" stroke="currentColor" strokeWidth="1.2" />
        <path d="M26 42V378" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" />
        <path
          d="M18 68C32 68 38 78 38 92C38 106 32 116 18 116"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M18 186C36 186 44 198 44 210C44 222 36 234 18 234"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M18 304C32 304 38 314 38 328C38 342 32 352 18 352"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <circle cx="18" cy="210" r="4" fill="currentColor" />
      </svg>

      {/* Nội dung chính bên trong khu vực Hình ảnh */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col gap-4 sm:gap-5 px-2 sm:px-4 xl:px-10 pt-2 pb-3">
        {/* Khu vực tiêu đề chính: Tên công trình + họa tiết truyền thống nền nhẹ hai bên */}
        <header className="relative shrink-0 flex flex-col items-center gap-3.5 py-1">
          {/* Họa tiết mây cuộn & hồi văn truyền thống Huế ẩn nhẹ làm nền phía bên trái */}
          <svg
            viewBox="0 0 240 120"
            aria-hidden="true"
            className="pointer-events-none select-none hidden md:block absolute -left-2 lg:left-0 top-1/2 -translate-y-1/2 w-40 lg:w-52 xl:w-60 h-auto text-[#C69C56] opacity-[0.17] z-0"
            fill="none"
          >
            {/* Khung hồi văn mảnh góc trái */}
            <path
              d="M6 16H54V28H18V56H6V16Z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <path
              d="M14 24H42V32H22V48"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.55"
            />
            {/* Nét mây cuộn mềm truyền thống Huế */}
            <path
              d="M10 92C26 76 48 70 68 76C82 80 86 92 76 98C68 102 58 96 62 88"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M54 72C70 50 98 44 124 52C138 56 142 68 130 74C122 78 112 72 116 64"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M114 48C136 32 164 30 190 40C202 45 214 46 226 42"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Nét sóng phụ & cánh sen mảnh */}
            <path
              d="M84 96C112 86 144 86 174 96C188 100 202 100 216 94"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeDasharray="3 5"
              opacity="0.75"
            />
            <path
              d="M148 70C156 62 166 62 174 70C166 78 156 78 148 70Z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <circle cx="161" cy="70" r="2" fill="currentColor" opacity="0.65" />
          </svg>

          {/* Họa tiết mây cuộn & hồi văn truyền thống Huế ẩn nhẹ làm nền phía bên phải (đối xứng) */}
          <svg
            viewBox="0 0 240 120"
            aria-hidden="true"
            className="pointer-events-none select-none hidden md:block absolute -right-2 lg:right-0 top-1/2 -translate-y-1/2 w-40 lg:w-52 xl:w-60 h-auto text-[#C69C56] opacity-[0.17] z-0 -scale-x-100"
            fill="none"
          >
            <path
              d="M6 16H54V28H18V56H6V16Z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <path
              d="M14 24H42V32H22V48"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.55"
            />
            <path
              d="M10 92C26 76 48 70 68 76C82 80 86 92 76 98C68 102 58 96 62 88"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M54 72C70 50 98 44 124 52C138 56 142 68 130 74C122 78 112 72 116 64"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M114 48C136 32 164 30 190 40C202 45 214 46 226 42"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M84 96C112 86 144 86 174 96C188 100 202 100 216 94"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeDasharray="3 5"
              opacity="0.75"
            />
            <path
              d="M148 70C156 62 166 62 174 70C166 78 156 78 148 70Z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <circle cx="161" cy="70" r="2" fill="currentColor" opacity="0.65" />
          </svg>

          <div className="relative z-10 w-full max-w-2xl flex items-center justify-center gap-3 sm:gap-4">
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C89B49]/75 to-[#C89B49]"
            />
            <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#C89B49] shrink-0" />
            <h2 className="font-artistic text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[0.02em] text-[#8A1414] text-center leading-tight drop-shadow-[0_1px_1px_rgba(138,20,20,0.08)]">
              {displayTitle}
            </h2>
            <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#C89B49] shrink-0" />
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C89B49]/75 to-[#C89B49]"
            />
          </div>

          {/* Bốn nút phân loại hình ảnh */}
          <div className="relative z-10">
            <GalleryCategories
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={handleSelectCategory}
            />
          </div>
        </header>

        {/* Khu vực hiển thị trạng thái tải / lỗi / trống / Gallery 3 cột */}
        {isLoading ? (
          <div
            aria-label="Đang tải thư viện hình ảnh"
            className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5 overflow-hidden pt-2"
          >
            {[0, 1, 2].map((col) => (
              <div
                key={col}
                className={`flex flex-col gap-4 ${col === 2 ? 'hidden lg:flex' : ''}`}
              >
                <div
                  className={`w-full rounded-xl bg-[#EFE4D1]/80 animate-pulse ${
                    col === 1 ? 'aspect-[4/3]' : 'aspect-[3/4]'
                  }`}
                />
                <div
                  className={`w-full rounded-xl bg-[#EFE4D1]/65 animate-pulse ${
                    col === 1 ? 'aspect-[3/4]' : 'aspect-[4/3]'
                  }`}
                />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-xl bg-[#FCF8F1] border border-[#DFB5B5] p-6 text-center space-y-3.5 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-[#FDF0F0] border border-[#E6B8B8] flex items-center justify-center mx-auto">
                <AlertTriangle className="w-5 h-5 text-[#9E1C1C]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#8A1414]">
                Không thể tải danh sách hình ảnh
              </h3>
              <p className="text-xs sm:text-sm text-[#6B2A2A] leading-relaxed">{errorMessage}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8A1414] hover:bg-[#720D0D] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Thử tải lại</span>
              </button>
            </div>
          </div>
        ) : notRegisteredMessage ? (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-xl bg-[#FCF8F1] border border-dashed border-[#D8C5A5] p-8 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-[#F4E9D6] border border-[#E2CCA5] flex items-center justify-center mx-auto">
                <Images className="w-5 h-5 text-[#8A1414]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#8A1414]">
                Chưa có thư viện hình ảnh
              </h3>
              <p className="text-sm text-[#574A3E] leading-relaxed">{notRegisteredMessage}</p>
            </div>
          </div>
        ) : activeImages.length === 0 ? (
          <div
            key={`empty-${activeCategory}`}
            className="heritage-gallery-fade flex-1 flex items-center justify-center p-4"
          >
            <div className="max-w-lg w-full rounded-xl bg-[#FCF8F1] border border-dashed border-[#D8C5A5] px-6 py-10 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-[#F4E9D6] border border-[#E2CCA5] flex items-center justify-center mx-auto">
                <Images className="w-5 h-5 text-[#8A1414]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#8A1414]">
                Chưa có hình ảnh cho mục “{activeCategoryMeta.label}”
              </h3>
              <p className="text-sm text-[#5A4C3E] leading-relaxed">
                Hệ thống sẽ tự động hiển thị ảnh ngay khi bạn bổ sung tệp hình ảnh vào thư mục{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#F2E7D3] text-[#7A0C0C] text-xs font-mono-tabular">
                  storage/images/{building.id}/{activeCategoryMeta.folder}/
                </code>{' '}
                hoặc cập nhật tệp{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#F2E7D3] text-[#7A0C0C] text-xs font-mono-tabular">
                  gallery.json
                </code>
                .
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#F5ECDD] hover:bg-[#EDE0C9] border border-[#DCC8A6] text-xs font-semibold text-[#7A0C0C] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Làm mới dữ liệu</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            key={activeCategory}
            className="heritage-gallery-fade flex-1 min-h-0 flex flex-col"
          >
            <GalleryColumns
              images={activeImages}
              isPaused={isLightboxOpen}
              onSelectImage={handleSelectImage}
            />
          </div>
        )}
      </div>

      {/* Lightbox chỉ mở trong phạm vi khu vực nội dung bên phải, không che Header & thanh vòng cung */}
      <ImageLightbox
        images={activeImages}
        activeIndex={lightboxIndex}
        onClose={handleCloseLightbox}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
};
