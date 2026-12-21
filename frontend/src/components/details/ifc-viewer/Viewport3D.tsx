import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Grid3x3,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  RefreshCw,
  RotateCcw,
  Scan,
  Upload,
} from 'lucide-react';
import { IfcModelLoadedPayload, IfcSceneController } from '../../../bim/IfcSceneController';
import { IfcHoverPayload, IfcLoadingProgress } from '../../../types/ifc';

interface Viewport3DProps {
  hasModel: boolean;
  loadingProgress: IfcLoadingProgress;
  errorMessage: string | null;
  emptyStateMessage?: string | null;
  allowManualUpload?: boolean;
  onDismissError: () => void;
  onErrorChange: (message: string | null) => void;
  onProgressChange: (progress: IfcLoadingProgress) => void;
  onSelectLocalId: (localId: number | null, highlightIds: number[]) => void;
  onHoverChange: (localId: number | null) => void;
  onModelLoaded: (payload: IfcModelLoadedPayload) => void;
  onRequestUpload?: () => void;
  onRetryLoad?: () => void;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  registerController: (controller: IfcSceneController | null) => void;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  hasModel,
  loadingProgress,
  errorMessage,
  emptyStateMessage,
  allowManualUpload = false,
  onDismissError,
  onErrorChange,
  onProgressChange,
  onSelectLocalId,
  onHoverChange,
  onModelLoaded,
  onRequestUpload,
  onRetryLoad,
  leftSidebarOpen,
  rightSidebarOpen,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  registerController,
}) => {
  const viewportWrapperRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<IfcSceneController | null>(null);

  const [hoverInfo, setHoverInfo] = useState<IfcHoverPayload | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gridVisible, setGridVisible] = useState(true);

  const callbacksRef = useRef({
    onSelectLocalId,
    onHoverChange,
    onProgressChange,
    onErrorChange,
    onModelLoaded,
  });
  callbacksRef.current = {
    onSelectLocalId,
    onHoverChange,
    onProgressChange,
    onErrorChange,
    onModelLoaded,
  };

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const ctrl = new IfcSceneController(mount, {
      onSelectLocalId: (localId, highlightIds) =>
        callbacksRef.current.onSelectLocalId(localId, highlightIds),
      onHoverComponent: (hover) => {
        setHoverInfo(hover);
        callbacksRef.current.onHoverChange(hover?.localId ?? null);
      },
      onProgressChange: (progress) => callbacksRef.current.onProgressChange(progress),
      onError: (msg) => callbacksRef.current.onErrorChange(msg),
      onContextLostChange: (lost) => setContextLost(lost),
      onModelLoaded: (payload) => callbacksRef.current.onModelLoaded(payload),
    });

    controllerRef.current = ctrl;
    registerController(ctrl);

    return () => {
      registerController(null);
      controllerRef.current = null;
      ctrl.dispose();
    };
  }, [registerController]);

  useEffect(() => {
    controllerRef.current?.setGridVisible(gridVisible);
  }, [gridVisible]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      controllerRef.current?.handleResize();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [leftSidebarOpen, rightSidebarOpen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(() => controllerRef.current?.handleResize(), 50);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const el = viewportWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const getTooltipPosition = () => {
    if (!hoverInfo || !viewportWrapperRef.current) return { left: 0, top: 0 };
    const rect = viewportWrapperRef.current.getBoundingClientRect();
    const relX = hoverInfo.x - rect.left;
    const relY = hoverInfo.y - rect.top;
    return {
      left: Math.min(Math.max(relX + 14, 12), Math.max(rect.width - 260, 12)),
      top: Math.min(Math.max(relY - 40, 12), Math.max(rect.height - 52, 12)),
    };
  };

  const tooltipPos = getTooltipPosition();

  return (
    <div
      ref={viewportWrapperRef}
      role="region"
      aria-label="Khung nhìn mô hình IFC 3D tương tác"
      className={`flex-1 min-w-0 relative bg-[#F4EFE6] overflow-hidden select-none ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* Vùng gắn khung vẽ WebGL */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Thanh công cụ tiện ích đồng bộ phong cách di sản */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-lg bg-[#FCF8F1]/95 backdrop-blur-xs border border-[#DFCCA8] shadow-md">
        <button
          type="button"
          onClick={onToggleLeftSidebar}
          title={leftSidebarOpen ? 'Ẩn cây cấu trúc IFC' : 'Hiện cây cấu trúc IFC'}
          aria-label={leftSidebarOpen ? 'Ẩn cây cấu trúc IFC' : 'Hiện cây cấu trúc IFC'}
          className={`p-2 rounded-md transition-colors cursor-pointer ${
            leftSidebarOpen
              ? 'text-[#7A0C0C] bg-[#8A1414]/12'
              : 'text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7]'
          }`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => void controllerRef.current?.fitToModel(true)}
          disabled={!hasModel}
          title="Vừa khung hình toàn mô hình"
          aria-label="Vừa khung hình toàn mô hình"
          className="p-2 rounded-md text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Scan className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => controllerRef.current?.resetCamera(true)}
          disabled={!hasModel}
          title="Đặt lại góc nhìn ban đầu"
          aria-label="Đặt lại góc nhìn ban đầu"
          className="p-2 rounded-md text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setGridVisible((g) => !g)}
          title={gridVisible ? 'Ẩn lưới mặt bằng' : 'Hiện lưới mặt bằng'}
          aria-label={gridVisible ? 'Ẩn lưới mặt bằng' : 'Hiện lưới mặt bằng'}
          className={`p-2 rounded-md transition-colors cursor-pointer ${
            gridVisible
              ? 'text-[#9A6E32] bg-[#F4E8D1]'
              : 'text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7]'
          }`}
        >
          <Grid3x3 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? 'Thu nhỏ toàn màn hình' : 'Xem toàn màn hình'}
          aria-label={isFullscreen ? 'Thu nhỏ toàn màn hình' : 'Xem toàn màn hình'}
          className="p-2 rounded-md text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7] transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleRightSidebar}
          title={rightSidebarOpen ? 'Ẩn bảng thông tin BIM' : 'Hiện bảng thông tin BIM'}
          aria-label={rightSidebarOpen ? 'Ẩn bảng thông tin BIM' : 'Hiện bảng thông tin BIM'}
          className={`p-2 rounded-md transition-colors cursor-pointer ${
            rightSidebarOpen
              ? 'text-[#7A0C0C] bg-[#8A1414]/12'
              : 'text-[#6E5D4C] hover:text-[#7A0C0C] hover:bg-[#F3E9D7]'
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>

      {/* Trạng thái chưa có dữ liệu mô hình IFC (không hiển thị nút upload thủ công ở luồng thông thường) */}
      {!hasModel && !loadingProgress.active && !errorMessage && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto max-w-md w-full rounded-xl bg-[#FCF8F1]/96 border border-[#DFCCA8] shadow-lg p-6 text-center space-y-3.5">
            <div className="w-12 h-12 rounded-full bg-[#F4E8D1] border border-[#DFC496] flex items-center justify-center mx-auto">
              <Box className="w-5 h-5 text-[#8A1414]" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#8A1414]">
                Chưa có dữ liệu mô hình 3D
              </h2>
              <p className="text-xs text-[#5E4F40] leading-relaxed">
                {emptyStateMessage ||
                  'Công trình này hiện chưa có tệp mô hình IFC được cấu hình trên máy chủ Backend.'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              {onRetryLoad && (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8A1414] hover:bg-[#720D0D] rounded-md transition-colors cursor-pointer shadow-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Kiểm tra lại</span>
                </button>
              )}

              {allowManualUpload && onRequestUpload && (
                <button
                  type="button"
                  onClick={onRequestUpload}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#A67536] hover:bg-[#8E622B] rounded-md transition-colors cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Tải tệp IFC</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Trạng thái lỗi toàn vùng khi chưa tải được mô hình */}
      {!hasModel && !loadingProgress.active && errorMessage && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto max-w-md w-full rounded-xl bg-[#FCF8F1] border border-[#DFB5B5] shadow-lg p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FDF0F0] border border-[#E6B8B8] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5 text-[#9E1C1C]" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#8A1414]">
                Không thể tải mô hình 3D
              </h2>
              <p className="text-xs text-[#6B2A2A] leading-relaxed">{errorMessage}</p>
            </div>

            <div className="flex items-center justify-center gap-2">
              {onRetryLoad && (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8A1414] hover:bg-[#720D0D] rounded-md transition-colors cursor-pointer shadow-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Thử tải lại</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDismissError}
                className="px-3.5 py-2 text-xs font-medium text-[#6B5A48] hover:text-[#2D221A] bg-[#F5ECDD] hover:bg-[#EDE0C9] rounded-md transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chú thích tên cấu kiện khi di chuột */}
      {hoverInfo && hasModel && !loadingProgress.active && (
        <div
          style={{ left: `${tooltipPos.left}px`, top: `${tooltipPos.top}px` }}
          className="pointer-events-none absolute z-20 px-2.5 py-1.5 rounded-md bg-[#FCF8F1]/96 border border-[#DFCCA8] shadow-md max-w-[260px]"
        >
          <div className="text-xs font-semibold text-[#2D221A] truncate">{hoverInfo.name}</div>
          <div className="text-[10.5px] text-[#736250] flex items-center gap-1.5 mt-0.5">
            {hoverInfo.entityType && (
              <span className="text-[#8A1414] font-medium truncate">{hoverInfo.entityType}</span>
            )}
            <span className="font-mono-tabular shrink-0">#{hoverInfo.localId}</span>
          </div>
        </div>
      )}

      {/* Hướng dẫn thao tác chuột góc dưới trái */}
      {hasModel && (
        <div className="pointer-events-none hidden sm:flex items-center gap-2.5 absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-md bg-[#FCF8F1]/92 border border-[#DFCCA8] shadow-xs text-[11px] text-[#5B4D3F]">
          <span>Kéo trái: Xoay 360°</span>
          <span aria-hidden="true">·</span>
          <span>Con lăn: Thu phóng</span>
          <span aria-hidden="true">·</span>
          <span>Kéo phải: Trượt góc nhìn</span>
          <span aria-hidden="true">·</span>
          <span>Nhấp chuột: Chọn</span>
        </div>
      )}

      {/* Chỉ báo tiến trình tải file từ Backend & dựng hình IFC */}
      {loadingProgress.active && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F4EFE6]/84 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#FCF8F1] border border-[#DFCCA8] shadow-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Loader2 className="w-4 h-4 text-[#8A1414] animate-spin shrink-0" />
                <span className="text-xs font-semibold text-[#2D221A] truncate">
                  {loadingProgress.stageLabel || 'Đang xử lý mô hình IFC…'}
                </span>
              </div>
              <span className="text-xs font-mono-tabular font-bold text-[#8A1414] shrink-0">
                {loadingProgress.percent}%
              </span>
            </div>

            <div className="w-full h-2 bg-[#ECE2D0] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8A1414] to-[#C89B49] transition-all duration-150"
                style={{ width: `${Math.min(100, Math.max(2, loadingProgress.percent))}%` }}
              />
            </div>

            <p className="text-[11px] text-[#7A6856]">
              Mô hình 3D dung lượng lớn đang được xử lý trực tiếp trên trình duyệt, vui lòng chờ
              trong giây lát.
            </p>
          </div>
        </div>
      )}

      {/* Thông báo lỗi dạng thanh nổi nếu đã có mô hình đang hiển thị */}
      {hasModel && errorMessage && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 max-w-md w-[90%] px-4 py-3 rounded-lg bg-[#FDF2F2] border border-[#E5B4B4] flex items-start justify-between gap-3 shadow-lg">
          <div className="flex items-start gap-2.5 text-xs text-[#7F2323]">
            <AlertTriangle className="w-4 h-4 text-[#A62121] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-semibold text-[#8A1414] hover:text-[#5C0B0B] shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Màn hình dự phòng khi mất ngữ cảnh đồ họa */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#F4EFE6]/95 p-6 text-center">
          <div className="max-w-sm space-y-2 p-5 rounded-xl bg-[#FCF8F1] border border-[#DFCCA8] shadow-lg">
            <AlertTriangle className="w-6 h-6 text-[#A67536] mx-auto" />
            <h3 className="text-sm font-semibold text-[#8A1414]">
              Ngữ cảnh đồ họa 3D tạm thời gián đoạn
            </h3>
            <p className="text-xs text-[#5E4F40]">
              Trình duyệt vừa thu hồi tạm thời tài nguyên đồ họa. Vui lòng tải lại trang hoặc khôi
              phục cửa sổ để tiếp tục hiển thị.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
