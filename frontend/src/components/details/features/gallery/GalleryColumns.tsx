import React, { useMemo } from 'react';
import { GalleryImageItem } from '../../../../services/imageApi';
import { GalleryColumn } from './GalleryColumn';
import { GalleryImage } from './GalleryImage';

interface GalleryColumnsProps {
  images: GalleryImageItem[];
  isPaused: boolean;
  onSelectImage: (image: GalleryImageItem) => void;
}

export const GalleryColumns: React.FC<GalleryColumnsProps> = ({
  images,
  isPaused,
  onSelectImage,
}) => {
  const columns = useMemo(() => {
    const col0: GalleryImageItem[] = [];
    const col1: GalleryImageItem[] = [];
    const col2: GalleryImageItem[] = [];

    images.forEach((img, index) => {
      const bucket = index % 3;
      if (bucket === 0) col0.push(img);
      else if (bucket === 1) col1.push(img);
      else col2.push(img);
    });

    return [col0, col1, col2] as const;
  }, [images]);

  // Nếu nhóm ảnh hiện chỉ có 1-2 ảnh, hiển thị gọn gàng không nhân bản giả sang cột trống
  if (images.length < 3) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto heritage-scroll py-2">
        <div
          className={`grid gap-5 mx-auto ${
            images.length === 1 ? 'grid-cols-1 max-w-xl' : 'grid-cols-1 sm:grid-cols-2 max-w-4xl'
          }`}
        >
          {images.map((img) => (
            <div key={img.id}>
              <GalleryImage image={img} onSelect={onSelectImage} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Tính thời lượng mượt mà và hơi lệch tốc độ giữa 3 cột để tạo cảm giác tự nhiên
  const getDuration = (count: number, baseFactor: number, minSeconds: number) => {
    const effectiveCards = Math.max(4, count);
    return Math.max(minSeconds, Math.round(effectiveCards * baseFactor));
  };

  return (
    <>
      {/* Mobile / Tablet (< lg): Hiển thị đầy đủ toàn bộ ảnh theo bố cục masonry dễ cuộn cảm ứng */}
      <div className="lg:hidden flex-1 min-h-0 overflow-y-auto heritage-scroll pb-4">
        <div className="columns-1 sm:columns-2 gap-4 space-y-4">
          {images.map((img) => (
            <div key={img.id} className="break-inside-avoid">
              <GalleryImage image={img} onSelect={onSelectImage} />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop (lg+): Bố cục 3 cột chuyển động tuần hoàn (Cột 1 & 3 đi lên, Cột 2 đi xuống) */}
      <div className="hidden lg:block relative flex-1 min-h-0 w-full overflow-hidden">
        {/* Viền mờ nhẹ ở mép trên và mép dưới giúp các dải ảnh cuộn vào/ra êm ái */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-7 bg-gradient-to-b from-[#FAF4EA] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-9 bg-gradient-to-t from-[#FAF4EA] to-transparent z-10"
        />

        <div className="grid grid-cols-3 gap-4 xl:gap-5 h-full">
          <GalleryColumn
            images={columns[0]}
            direction="up"
            durationSeconds={getDuration(columns[0].length, 9.5, 36)}
            globalPaused={isPaused}
            onSelectImage={onSelectImage}
          />

          <GalleryColumn
            images={columns[1]}
            direction="down"
            durationSeconds={getDuration(columns[1].length, 11.2, 44)}
            globalPaused={isPaused}
            onSelectImage={onSelectImage}
          />

          <GalleryColumn
            images={columns[2]}
            direction="up"
            durationSeconds={getDuration(columns[2].length, 10.2, 40)}
            globalPaused={isPaused}
            onSelectImage={onSelectImage}
          />
        </div>
      </div>
    </>
  );
};
