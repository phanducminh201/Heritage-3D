import React, { useState } from 'react';
import { ImageOff, ZoomIn } from 'lucide-react';
import { GalleryImageItem } from '../../../../services/imageApi';

interface GalleryImageProps {
  image: GalleryImageItem;
  onSelect: (image: GalleryImageItem) => void;
}

export const GalleryImage: React.FC<GalleryImageProps> = ({ image, onSelect }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(image)}
      className="group relative block w-full overflow-hidden rounded-xl border border-[#E5D7BF] bg-[#F3E9D8] shadow-[0_4px_14px_-4px_rgba(58,38,18,0.14)] hover:shadow-[0_12px_26px_-8px_rgba(122,12,12,0.28)] hover:border-[#C99B49]/75 transition-all duration-300 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8A1414]"
      aria-label={`Phóng to hình ảnh: ${image.title}`}
    >
      {/* Placeholder mượt trong lúc ảnh đang tải */}
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="w-full aspect-[4/3] bg-gradient-to-br from-[#F3E9D8] via-[#FAF3E6] to-[#EDE0C9] animate-pulse"
        />
      )}

      {failed ? (
        <div className="w-full aspect-[4/3] flex flex-col items-center justify-center gap-2 px-4 text-center bg-[#F5ECDD] text-[#7A6856]">
          <ImageOff className="w-6 h-6 text-[#A67536]" aria-hidden="true" />
          <span className="text-xs font-medium">Không thể tải hình ảnh</span>
          <span className="text-[11px] text-[#8E7B67] truncate max-w-full">{image.filename}</span>
        </div>
      ) : (
        <img
          src={image.url}
          alt={image.title}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
          className={`w-full h-auto block transition-all duration-500 ease-out group-hover:scale-[1.04] ${
            loaded ? 'opacity-100' : 'opacity-0 absolute inset-0'
          }`}
        />
      )}

      {/* Lớp phủ tối nhẹ + kính lúp khi rê chuột vào ảnh */}
      {!failed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F120D]/72 via-[#1F120D]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3"
        >
          <div className="flex justify-end">
            <span className="w-8 h-8 rounded-full bg-[#7A0C0C]/85 border border-[#E5B85C]/70 text-[#FAF3E6] flex items-center justify-center shadow-md translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
              <ZoomIn className="w-4 h-4" />
            </span>
          </div>

          <div className="translate-y-1.5 group-hover:translate-y-0 transition-transform duration-300 space-y-0.5">
            <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug drop-shadow-xs line-clamp-1">
              {image.title}
            </p>
            {image.description && (
              <p className="text-[11px] text-[#F5E6CC]/90 line-clamp-1">{image.description}</p>
            )}
          </div>
        </div>
      )}
    </button>
  );
};
