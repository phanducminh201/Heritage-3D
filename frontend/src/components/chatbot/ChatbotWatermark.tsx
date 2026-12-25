import React, { useEffect, useState } from 'react';

const SOURCE_KTCN_LOGO = '/src/assets/images/logo_truong_ktcn.png';

// Tông vàng be / nâu nhạt hòa hợp với nền kem #F8F3E8
const WATERMARK_TINT_RGB = { r: 158, g: 122, b: 68 } as const;

let cachedTransparentWatermarkUrl: string | null = null;
let pendingWatermarkPromise: Promise<string> | null = null;

/**
 * Tách bỏ hoàn toàn nền trắng của `logo_truong_ktcn.png` (không chỉnh sửa hay ghi đè file gốc),
 * giữ nguyên 100% tỷ lệ và hình khối logo, đồng thời chuyển sang phiên bản PNG nền trong suốt
 * đơn sắc tông vàng be/nâu nhạt để làm watermark tinh tế phía sau hội thoại.
 */
function buildTransparentWatermarkDataUrl(src: string): Promise<string> {
  if (cachedTransparentWatermarkUrl) {
    return Promise.resolve(cachedTransparentWatermarkUrl);
  }
  if (pendingWatermarkPromise) {
    return pendingWatermarkPromise;
  }

  pendingWatermarkPromise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          reject(new Error('Invalid logo dimensions'));
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a === 0) continue;

          // Độ đậm màu thực của pixel so với nền trắng (255,255,255):
          // - Pixel nền trắng & khoảng trắng âm bản -> minChannel ~ 255 -> alpha = 0 (trong suốt hoàn toàn)
          // - Pixel viền khử răng cưa -> chuyển alpha mềm mại
          // - Pixel thân logo (đỏ/cam HUET) -> giữ sắc nét ở màu vàng đồng/nâu nhạt
          const minChannel = Math.min(r, g, b);
          const inkStrength = (255 - minChannel) / 255;

          if (inkStrength <= 0.06) {
            data[i + 3] = 0;
            continue;
          }

          const normalizedAlpha = Math.min(1, (inkStrength - 0.06) / 0.82);
          data[i] = WATERMARK_TINT_RGB.r;
          data[i + 1] = WATERMARK_TINT_RGB.g;
          data[i + 2] = WATERMARK_TINT_RGB.b;
          data[i + 3] = Math.round(normalizedAlpha * a);
        }

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        cachedTransparentWatermarkUrl = dataUrl;
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error('Failed to load KTCN logo'));
    img.src = src;
  }).finally(() => {
    pendingWatermarkPromise = null;
  });

  return pendingWatermarkPromise;
}

export const ChatbotWatermark: React.FC = () => {
  const [watermarkSrc, setWatermarkSrc] = useState<string | null>(cachedTransparentWatermarkUrl);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (cachedTransparentWatermarkUrl) {
      setWatermarkSrc(cachedTransparentWatermarkUrl);
      return;
    }

    let cancelled = false;
    void buildTransparentWatermarkDataUrl(SOURCE_KTCN_LOGO)
      .then((url) => {
        if (!cancelled) {
          setWatermarkSrc(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHasFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (hasFailed || !watermarkSrc) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden p-8"
    >
      <img
        src={watermarkSrc}
        alt=""
        draggable={false}
        className="w-[62%] max-w-[230px] h-auto object-contain opacity-[0.065]"
      />
    </div>
  );
};
