import React from 'react';
import { BookOpen, CirclePlay, FileText, Image } from 'lucide-react';
import { DetailFeatureId } from './types';

interface FeaturePlaceholderProps {
  featureId: Exclude<DetailFeatureId, 'introduction' | 'model3d'>;
  buildingName: string;
}

const FEATURE_META: Record<
  Exclude<DetailFeatureId, 'introduction' | 'model3d'>,
  { title: string; summary: string }
> = {
  images: {
    title: 'Hình ảnh công trình',
    summary:
      'Khu vực trưng bày thư viện ảnh hiện trạng và chi tiết kiến trúc của công trình đang được phát triển cho giai đoạn tiếp theo.',
  },
  video: {
    title: 'Video tư liệu',
    summary:
      'Khu vực trình chiếu video giới thiệu và tư liệu ghi hình công trình đang được phát triển cho giai đoạn tiếp theo.',
  },
  research: {
    title: 'Nghiên cứu',
    summary:
      'Khu vực tổng hợp các bài nghiên cứu, phân tích kiến trúc và lịch sử liên quan đến công trình đang được phát triển cho giai đoạn tiếp theo.',
  },
  documents: {
    title: 'Tài liệu',
    summary:
      'Khu vực lưu trữ hồ sơ bản vẽ, tư liệu số hóa và tài liệu tham khảo của công trình đang được phát triển cho giai đoạn tiếp theo.',
  },
};

function renderPlaceholderIcon(
  featureId: Exclude<DetailFeatureId, 'introduction' | 'model3d'>
) {
  const cls = 'w-7 h-7 text-[#8A1414]';
  switch (featureId) {
    case 'images':
      return <Image className={cls} aria-hidden="true" />;
    case 'video':
      return <CirclePlay className={cls} aria-hidden="true" />;
    case 'research':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'documents':
      return <FileText className={cls} aria-hidden="true" />;
  }
}

export const FeaturePlaceholder: React.FC<FeaturePlaceholderProps> = ({
  featureId,
  buildingName,
}) => {
  const meta = FEATURE_META[featureId];

  return (
    <section
      aria-label={meta.title}
      className="w-full max-w-4xl mx-auto py-8 sm:py-12"
    >
      <div className="rounded-xl bg-[#FCF8F1] border border-dashed border-[#D8C5A5] px-6 py-12 sm:px-10 text-center space-y-4 shadow-xs">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#F4E9D6] border border-[#E2CCA5] flex items-center justify-center">
          {renderPlaceholderIcon(featureId)}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A6E32]">
            {buildingName}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#8A1414]">
            {meta.title}
          </h2>
        </div>

        <p className="text-sm sm:text-[15px] text-[#574A3E] max-w-xl mx-auto leading-relaxed">
          {meta.summary}
        </p>
      </div>
    </section>
  );
};
