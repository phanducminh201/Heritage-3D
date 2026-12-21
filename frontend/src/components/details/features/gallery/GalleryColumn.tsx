import React, { useMemo, useState } from 'react';
import { GalleryImageItem } from '../../../../services/imageApi';
import { GalleryImage } from './GalleryImage';

interface GalleryColumnProps {
  images: GalleryImageItem[];
  direction: 'up' | 'down';
  durationSeconds: number;
  globalPaused: boolean;
  onSelectImage: (image: GalleryImageItem) => void;
}

const MIN_ITEMS_PER_HALF_TRACK = 4;

export const GalleryColumn: React.FC<GalleryColumnProps> = ({
  images,
  direction,
  durationSeconds,
  globalPaused,
  onSelectImage,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Nhân bản có kiểm soát để mỗi nửa dải luôn đủ chiều cao khung nhìn, tránh khoảng trắng khi lặp
  const halfTrackItems = useMemo(() => {
    if (images.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(MIN_ITEMS_PER_HALF_TRACK / images.length));
    const expanded: { key: string; item: GalleryImageItem }[] = [];
    for (let r = 0; r < repeatCount; r += 1) {
      for (let i = 0; i < images.length; i += 1) {
        expanded.push({
          key: `r${r}-${images[i].id}-${i}`,
          item: images[i],
        });
      }
    }
    return expanded;
  }, [images]);

  const isPaused = globalPaused || isHovered;
  const trackClassName =
    direction === 'up' ? 'heritage-gallery-track-up' : 'heritage-gallery-track-down';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative h-full overflow-hidden motion-reduce:overflow-y-auto heritage-scroll"
    >
      <div
        className={`flex flex-col ${trackClassName}`}
        style={{
          animationDuration: `${durationSeconds}s`,
          animationPlayState: isPaused ? 'paused' : 'running',
        }}
      >
        {/* Dải 1 */}
        <div className="flex flex-col gap-4 pb-4">
          {halfTrackItems.map(({ key, item }) => (
            <GalleryImage key={`a-${key}`} image={item} onSelect={onSelectImage} />
          ))}
        </div>

        {/* Dải 2 nhân bản liền mạch cho vòng lặp vô hạn (ẩn khi người dùng bật giảm chuyển động) */}
        <div aria-hidden="true" className="flex flex-col gap-4 pb-4 motion-reduce:hidden">
          {halfTrackItems.map(({ key, item }) => (
            <GalleryImage key={`b-${key}`} image={item} onSelect={onSelectImage} />
          ))}
        </div>
      </div>
    </div>
  );
};
