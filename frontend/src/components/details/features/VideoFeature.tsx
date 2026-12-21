import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Film,
  Info,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { BuildingItem } from '../../../data/buildings';
import {
  BuildingVideoData,
  fetchBuildingVideo,
  isSafeExternalUrl,
  VideoApiError,
} from '../../../services/videoApi';

interface VideoFeatureProps {
  building: BuildingItem;
}

export const VideoFeature: React.FC<VideoFeatureProps> = ({ building }) => {
  const [videoData, setVideoData] = useState<BuildingVideoData | null>(null);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [notFoundMessage, setNotFoundMessage] = useState<string | null>(null);

  const [isVideoBuffering, setIsVideoBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadVideoMetadata = async () => {
      setIsLoadingMeta(true);
      setMetaError(null);
      setNotFoundMessage(null);
      setPlaybackError(null);
      setIsVideoBuffering(false);

      try {
        const data = await fetchBuildingVideo(building.id, controller.signal);
        if (cancelled) return;
        setVideoData(data);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof VideoApiError) {
          if (err.code === 'aborted') return;
          if (err.code === 'not_found') {
            setVideoData(null);
            setNotFoundMessage(err.message);
          } else {
            setVideoData(null);
            setMetaError(err.message);
          }
        } else {
          setVideoData(null);
          setMetaError('Đã xảy ra lỗi không xác định khi tải thông tin video.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingMeta(false);
        }
      }
    };

    void loadVideoMetadata();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [building.id, reloadToken]);

  const handleRetry = useCallback(() => {
    setPlaybackError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  const displayTitle = (videoData?.buildingName || building.name).trim();
  const displayDescription =
    videoData?.description ||
    `Khám phá kiến trúc, lịch sử và những giá trị văn hóa của ${displayTitle}`;

  const source = videoData?.source;
  const hasSafeSourceUrl = Boolean(source?.url && isSafeExternalUrl(source.url));
  const hasAnySourceInfo = Boolean(
    source &&
      (source.originalTitle || source.author || source.platform || hasSafeSourceUrl)
  );

  return (
    <article
      aria-label={`Video giới thiệu ${displayTitle}`}
      className="heritage-gallery-fade w-full max-w-5xl mx-auto space-y-6 pb-8"
    >
      {/* Khu vực tiêu đề: Tên công trình + mô tả ngắn + hoa văn truyền thống nhẹ hai bên đồng bộ Trang Hình ảnh */}
      <header className="relative flex flex-col items-center gap-2 py-1 text-center">
        {/* Họa tiết truyền thống mờ bên trái */}
        <svg
          viewBox="0 0 240 120"
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:block absolute -left-2 lg:left-0 top-1/2 -translate-y-1/2 w-36 lg:w-48 xl:w-56 h-auto text-[#C69C56] opacity-[0.16] z-0"
          fill="none"
        >
          <path d="M6 16H54V28H18V56H6V16Z" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
          <path d="M14 24H42V32H22V48" stroke="currentColor" strokeWidth="1" opacity="0.55" />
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
        </svg>

        {/* Họa tiết truyền thống mờ bên phải (đối xứng) */}
        <svg
          viewBox="0 0 240 120"
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:block absolute -right-2 lg:right-0 top-1/2 -translate-y-1/2 w-36 lg:w-48 xl:w-56 h-auto text-[#C69C56] opacity-[0.16] z-0 -scale-x-100"
          fill="none"
        >
          <path d="M6 16H54V28H18V56H6V16Z" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
          <path d="M14 24H42V32H22V48" stroke="currentColor" strokeWidth="1" opacity="0.55" />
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
        </svg>

        <div className="relative z-10 w-full max-w-2xl flex items-center justify-center gap-3 sm:gap-4">
          <span
            aria-hidden="true"
            className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C89B49]/75 to-[#C89B49]"
          />
          <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#C89B49] shrink-0" />
          <h2 className="font-artistic text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[0.02em] text-[#8A1414] leading-tight">
            {displayTitle}
          </h2>
          <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#C89B49] shrink-0" />
          <span
            aria-hidden="true"
            className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C89B49]/75 to-[#C89B49]"
          />
        </div>

        <p className="relative z-10 text-sm sm:text-[15px] text-[#5B4D3F] max-w-2xl leading-relaxed px-2">
          {displayDescription}
        </p>
      </header>

      {/* Khu vực phát video trung tâm tỷ lệ 16:9 */}
      <section aria-label="Trình phát video" className="w-full max-w-4xl mx-auto">
        {isLoadingMeta ? (
          <div className="aspect-video w-full rounded-xl border border-[#DFCCA8] bg-[#EFE5D4] animate-pulse flex flex-col items-center justify-center gap-2.5 text-[#7A6856]">
            <Loader2 className="w-6 h-6 text-[#8A1414] animate-spin" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-medium">Đang tải thông tin video…</span>
          </div>
        ) : metaError ? (
          <div className="aspect-video w-full rounded-xl bg-[#FCF8F1] border border-[#DFB5B5] flex flex-col items-center justify-center p-6 text-center space-y-3.5 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#FDF0F0] border border-[#E6B8B8] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-[#9E1C1C]" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl font-bold text-[#8A1414]">
              Không thể tải video
            </h3>
            <p className="text-xs sm:text-sm text-[#6B2A2A] max-w-md leading-relaxed">
              {metaError}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8A1414] hover:bg-[#720D0D] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thử tải lại</span>
            </button>
          </div>
        ) : notFoundMessage || !videoData ? (
          <div className="aspect-video w-full rounded-xl bg-[#FCF8F1] border border-dashed border-[#D8C5A5] flex flex-col items-center justify-center p-6 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-[#F4E9D6] border border-[#E2CCA5] flex items-center justify-center">
              <Film className="w-5 h-5 text-[#8A1414]" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl font-bold text-[#8A1414]">
              Chưa có video giới thiệu
            </h3>
            <p className="text-sm text-[#5A4C3E] max-w-md leading-relaxed">
              {notFoundMessage || 'Hiện chưa có tệp video MP4 cho công trình này.'}
            </p>
          </div>
        ) : (
          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#DFCCA8] bg-[#18120E] shadow-[0_18px_40px_-14px_rgba(62,36,16,0.28)]">
            <video
              key={`${videoData.videoUrl}-${reloadToken}`}
              controls
              preload="metadata"
              playsInline
              poster={building.thumbnail}
              onWaiting={() => setIsVideoBuffering(true)}
              onCanPlay={() => setIsVideoBuffering(false)}
              onPlaying={() => {
                setIsVideoBuffering(false);
                setPlaybackError(null);
              }}
              onError={() => {
                setIsVideoBuffering(false);
                setPlaybackError(
                  'Không thể phát tệp video này. Tệp có thể bị gián đoạn kết nối hoặc định dạng không được trình duyệt hỗ trợ.'
                );
              }}
              className="w-full h-full object-contain bg-[#18120E]"
            >
              <source src={videoData.videoUrl} type={videoData.mimeType || 'video/mp4'} />
              Trình duyệt của bạn không hỗ trợ phát video HTML5 định dạng MP4.
            </video>

            {/* Trạng thái đang đệm dữ liệu video */}
            {isVideoBuffering && !playbackError && (
              <div className="pointer-events-none absolute top-3.5 right-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1F140E]/80 backdrop-blur-xs border border-[#E5C687]/45 text-xs text-[#FAF0DF] shadow-md">
                <Loader2 className="w-3.5 h-3.5 text-[#F5D061] animate-spin" aria-hidden="true" />
                <span>Đang tải video…</span>
              </div>
            )}

            {/* Thông báo lỗi phát video */}
            {playbackError && (
              <div className="absolute inset-0 z-10 bg-[#1B120E]/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3.5">
                <AlertTriangle className="w-8 h-8 text-[#F5D061]" aria-hidden="true" />
                <p className="text-sm text-[#FAF0DF] max-w-md leading-relaxed">{playbackError}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8A1414] hover:bg-[#A61B1B] text-white text-xs sm:text-sm font-semibold border border-[#E5C687]/50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tải lại video</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Khu vực ghi nguồn video riêng biệt, phân cấp rõ ràng nhưng nhẹ nhàng hơn video */}
      {videoData && !metaError && !notFoundMessage && (
        <section
          aria-labelledby="video-source-heading"
          className="w-full max-w-4xl mx-auto rounded-xl bg-[#F5ECDD]/85 border border-[#E4D6BE] px-5 py-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5D7BF]">
            <h3
              id="video-source-heading"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#8A1414]"
            >
              <Info className="w-3.5 h-3.5 text-[#A67536] shrink-0" aria-hidden="true" />
              <span>Nguồn video</span>
            </h3>

            {hasSafeSourceUrl && source && (
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FCF8F1] hover:bg-white border border-[#DCC8A6] hover:border-[#C89B49] text-xs font-semibold text-[#8A1414] transition-colors"
              >
                <span>Xem nguồn</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>

          {hasAnySourceInfo && source ? (
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-xs sm:text-[13px]">
              {source.originalTitle && (
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-[#84725E] font-medium">
                    Tên video gốc
                  </dt>
                  <dd className="text-[#2D221A] font-medium mt-0.5 break-words">
                    {source.originalTitle}
                  </dd>
                </div>
              )}

              {source.author && (
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-[#84725E] font-medium">
                    Tác giả / Đơn vị sản xuất
                  </dt>
                  <dd className="text-[#2D221A] font-medium mt-0.5 break-words">{source.author}</dd>
                </div>
              )}

              {source.platform && (
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-[#84725E] font-medium">
                    Nền tảng xuất bản
                  </dt>
                  <dd className="text-[#2D221A] font-medium mt-0.5 break-words">
                    {source.platform}
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="text-xs sm:text-[13px] text-[#736250] italic">
              Thông tin nguồn video đang được cập nhật.
            </p>
          )}
        </section>
      )}
    </article>
  );
};
