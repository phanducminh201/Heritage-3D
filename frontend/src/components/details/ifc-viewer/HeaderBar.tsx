import React from 'react';
import { Box, Maximize2, RefreshCw, Upload } from 'lucide-react';
import { IfcModelSummary } from '../../../types/ifc';

interface HeaderBarProps {
  modelSummary: IfcModelSummary | null;
  isLoading: boolean;
  buildingName?: string;
  embedded?: boolean;
  allowManualUpload?: boolean;
  onRequestUpload?: () => void;
  onRetryLoad?: () => void;
  onOpenFullscreen?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  modelSummary,
  isLoading,
  buildingName,
  embedded = false,
  allowManualUpload = false,
  onRequestUpload,
  onRetryLoad,
  onOpenFullscreen,
}) => {
  return (
    <header className="h-12 shrink-0 bg-[#F6EEE0] border-b border-[#E2D3B8] px-3.5 lg:px-4 flex items-center justify-between gap-3 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-7 h-7 rounded-md bg-[#8A1414]/10 border border-[#8A1414]/25 flex items-center justify-center shrink-0">
          <Box className="w-4 h-4 text-[#8A1414]" aria-hidden="true" />
        </span>

        <span
          className={`${
            embedded ? 'text-sm font-bold text-[#7A0C0C]' : 'font-display text-lg font-bold text-[#7A0C0C]'
          } truncate`}
        >
          {buildingName || 'DI SẢN 3D'}
        </span>

        <span className="hidden md:inline text-[#D5C2A1]" aria-hidden="true">
          |
        </span>

        {modelSummary ? (
          <div className="hidden md:flex items-center gap-2 text-xs text-[#5B4D3F] min-w-0">
            <span className="truncate font-medium text-[#2D221A] max-w-[180px] xl:max-w-[240px]">
              {modelSummary.fileName}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#EFE0C3] text-[#7A1E14] text-[10.5px] font-semibold font-mono-tabular shrink-0">
              {modelSummary.schema ?? 'IFC'}
            </span>
            <span className="whitespace-nowrap shrink-0 text-[#6F5E4D] font-mono-tabular">
              {formatFileSize(modelSummary.fileSizeBytes)} ·{' '}
              {modelSummary.geometryItemsCount.toLocaleString('vi-VN')} cấu kiện
            </span>
          </div>
        ) : (
          <span className="hidden md:inline text-xs text-[#736250] truncate">
            {isLoading
              ? 'Đang tải và dựng mô hình kiến trúc 3D…'
              : 'Không gian tương tác mô hình IFC 3D & thông tin BIM'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {onRetryLoad && (
          <button
            type="button"
            disabled={isLoading}
            onClick={onRetryLoad}
            title="Tải lại mô hình 3D từ máy chủ"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#7A0C0C] bg-[#FCF8F1] hover:bg-white border border-[#DCC8A6] disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Tải lại</span>
          </button>
        )}

        {onOpenFullscreen && (
          <button
            type="button"
            onClick={onOpenFullscreen}
            title="Mở trình xem 3D toàn màn hình"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#8A1414] hover:bg-[#720D0D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Toàn màn hình</span>
          </button>
        )}

        {allowManualUpload && onRequestUpload && (
          <button
            type="button"
            disabled={isLoading}
            onClick={onRequestUpload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#A67536] hover:bg-[#8E622B] disabled:opacity-60 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tải tệp IFC</span>
          </button>
        )}
      </div>
    </header>
  );
};
