import React, { useEffect, useState } from 'react';

interface AssistantLogoProps {
  className?: string;
}

const CHATBOT_LOGO_SRC = '/src/assets/images/logo_chatbot.jpg';

let cachedProcessedLogoUrl: string | null = null;
let pendingLogoPromise: Promise<string> | null = null;

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Tách bỏ màu nền đỏ gạch có sẵn trong ảnh logo chatbot (cả ngoài lẫn trong khung bong bóng
 * hội thoại, đồng thời loại bỏ dấu sao nhỏ ở góc dưới phải) và cắt gọn sát khung logo để hiển thị
 * sắc nét trực tiếp trên nền đỏ đô (#821813) của website.
 */
function buildTransparentChatbotLogo(src: string): Promise<string> {
  if (cachedProcessedLogoUrl) {
    return Promise.resolve(cachedProcessedLogoUrl);
  }
  if (pendingLogoPromise) {
    return pendingLogoPromise;
  }

  pendingLogoPromise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          reject(new Error('Invalid chatbot logo dimensions'));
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

        // Lấy mẫu màu nền trực tiếp từ góc trên trái của ảnh
        const sampleIdx = (Math.min(6, height - 1) * width + Math.min(6, width - 1)) * 4;
        const bgR = data[sampleIdx];
        const bgG = data[sampleIdx + 1];
        const bgB = data[sampleIdx + 2];

        const BG_TOLERANCE = 50;
        const FEATHER_LIMIT = 95;

        const centerX = width * 0.5;
        const centerY = height * 0.5;
        const sparkleMinRadius = Math.min(width, height) * 0.47;

        // Tách toàn bộ pixel nền đỏ gạch (ngoài, trong bong bóng và khe giữa cánh sen)
        // đồng thời loại bỏ dấu sao nhỏ nằm hẳn ngoài vòng tròn góc dưới phải mà không cắt vào viền bong bóng
        let minX = width;
        let minY = height;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 4;

            const isOuterBottomRightSparkle =
              x > width * 0.83 &&
              y > height * 0.83 &&
              Math.hypot(x - centerX, y - centerY) > sparkleMinRadius;

            if (isOuterBottomRightSparkle) {
              data[idx + 3] = 0;
              continue;
            }

            const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
            if (dist <= BG_TOLERANCE) {
              data[idx + 3] = 0;
              continue;
            }

            if (dist < FEATHER_LIMIT) {
              const factor = (dist - BG_TOLERANCE) / (FEATHER_LIMIT - BG_TOLERANCE);
              data[idx + 3] = Math.round(data[idx + 3] * factor);
            }

            if (data[idx + 3] > 24) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        // Cắt sát khung logo (padding = 0) để hiển thị to, rõ và cân đối bên trong nút tròn
        if (maxX > minX && maxY > minY) {
          const cropW = maxX - minX + 1;
          const cropH = maxY - minY + 1;
          const outSize = Math.max(cropW, cropH);

          const outCanvas = document.createElement('canvas');
          outCanvas.width = outSize;
          outCanvas.height = outSize;
          const outCtx = outCanvas.getContext('2d');
          if (outCtx) {
            const offsetX = Math.round((outSize - cropW) / 2);
            const offsetY = Math.round((outSize - cropH) / 2);
            outCtx.drawImage(canvas, minX, minY, cropW, cropH, offsetX, offsetY, cropW, cropH);
            const resultUrl = outCanvas.toDataURL('image/png');
            cachedProcessedLogoUrl = resultUrl;
            resolve(resultUrl);
            return;
          }
        }

        const fallbackUrl = canvas.toDataURL('image/png');
        cachedProcessedLogoUrl = fallbackUrl;
        resolve(fallbackUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error('Failed to load chatbot logo image'));
    img.src = src;
  }).finally(() => {
    pendingLogoPromise = null;
  });

  return pendingLogoPromise;
}

/**
 * Logo chính thức của Trợ lý Di sản Assistant (bong bóng hội thoại kết hợp hoa sen khảm vàng).
 * Tự động tách nền ảnh gốc để hiển thị trực tiếp trên nền đỏ đô (#821813) của website.
 */
export const AssistantLogo: React.FC<AssistantLogoProps> = ({ className = 'w-8 h-8' }) => {
  const [logoSrc, setLogoSrc] = useState<string>(cachedProcessedLogoUrl || CHATBOT_LOGO_SRC);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (cachedProcessedLogoUrl) {
      setLogoSrc(cachedProcessedLogoUrl);
      return;
    }

    let cancelled = false;
    void buildTransparentChatbotLogo(CHATBOT_LOGO_SRC)
      .then((processedUrl) => {
        if (!cancelled) {
          setLogoSrc(processedUrl);
        }
      })
      .catch(() => {
        // Nếu không tách nền được bằng canvas, giữ ảnh gốc để fallback
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (hasError) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center rounded-full font-display font-bold text-[#F6DFB0] ${className}`}
      >
        A
      </span>
    );
  }

  return (
    <img
      src={logoSrc}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setHasError(true)}
      className={`${className} object-contain select-none pointer-events-none`}
    />
  );
};
