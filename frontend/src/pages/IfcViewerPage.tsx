import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HeaderBar } from '../components/details/ifc-viewer/HeaderBar';
import { LeftSidebar } from '../components/details/ifc-viewer/LeftSidebar';
import { RightSidebar } from '../components/details/ifc-viewer/RightSidebar';
import { Viewport3D } from '../components/details/ifc-viewer/Viewport3D';
import { IfcModelLoadedPayload, IfcSceneController } from '../bim/IfcSceneController';
import { extractComponentDetails } from '../bim/ifcPropertyParser';
import {
  downloadIfcBytes,
  fetchBuildingIfcMetadata,
  IfcApiError,
} from '../services/ifcApi';
import {
  IfcComponentDetails,
  IfcLoadingProgress,
  IfcModelSummary,
  IfcSpatialNode,
} from '../types/ifc';

interface IfcViewerPageProps {
  /** Khi nhúng vào vùng nội dung của Trang chi tiết, lấp đầy container cha thay vì toàn màn hình */
  embedded?: boolean;
  /** Mã công trình để tự động gọi API lấy thông tin và nạp mô hình IFC từ Backend */
  buildingId?: string;
  /** Tên công trình hiển thị trên thanh tiêu đề trình xem */
  buildingName?: string;
  /** Cho phép tải tệp IFC thủ công (tắt mặc định trong luồng người dùng thông thường) */
  allowManualUpload?: boolean;
  /** Nút mở toàn màn hình khi đang nhúng trong Trang chi tiết */
  onOpenFullscreen?: () => void;
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const IfcViewerPage: React.FC<IfcViewerPageProps> = ({
  embedded = false,
  buildingId,
  buildingName,
  allowManualUpload = false,
  onOpenFullscreen,
}) => {
  const sceneControllerRef = useRef<IfcSceneController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailFetchSeqRef = useRef(0);

  const [controllerReady, setControllerReady] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const [modelSummary, setModelSummary] = useState<IfcModelSummary | null>(null);
  const [spatialTree, setSpatialTree] = useState<IfcSpatialNode[]>([]);
  const [nodeByLocalId, setNodeByLocalId] = useState<Map<number, IfcSpatialNode>>(() => new Map());

  const [selectedLocalId, setSelectedLocalId] = useState<number | null>(null);
  const [selectedHighlightIds, setSelectedHighlightIds] = useState<number[]>([]);
  const [hoveredLocalId, setHoveredLocalId] = useState<number | null>(null);

  const [selectedDetails, setSelectedDetails] = useState<IfcComponentDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const [loadingProgress, setLoadingProgress] = useState<IfcLoadingProgress>({
    active: false,
    percent: 0,
    stageLabel: '',
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emptyStateMessage, setEmptyStateMessage] = useState<string | null>(null);

  // Tối ưu diện tích Viewport 3D: khi nhúng trong Trang chi tiết, mở cây bên trái trên màn hình rộng
  // và tự động mở bảng BIM bên phải ngay khi người dùng nhấp chọn cấu kiện.
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= (embedded ? 1280 : 1024) : !embedded
  );
  const [rightSidebarOpen, setRightSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? !embedded && window.innerWidth >= 1280 : false
  );

  const registerController = useCallback((ctrl: IfcSceneController | null) => {
    sceneControllerRef.current = ctrl;
    setControllerReady(ctrl !== null);
  }, []);

  const handleRequestUpload = useCallback(() => {
    if (!allowManualUpload) return;
    fileInputRef.current?.click();
  }, [allowManualUpload]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    detailFetchSeqRef.current += 1;
    setSelectedLocalId(null);
    setSelectedHighlightIds([]);
    setSelectedDetails(null);
    setHoveredLocalId(null);
    setEmptyStateMessage(null);
    void sceneControllerRef.current?.loadIfcFile(file);
  }, []);

  const handleRetryLoad = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  // Tự động gọi Backend API -> nhận URL file IFC -> tải dữ liệu -> nạp vào IfcSceneController
  useEffect(() => {
    if (!buildingId || !controllerReady) return;

    const controller = new AbortController();
    let cancelled = false;

    const loadFromBackend = async () => {
      detailFetchSeqRef.current += 1;
      setModelSummary(null);
      setSpatialTree([]);
      setNodeByLocalId(new Map());
      setSelectedLocalId(null);
      setSelectedHighlightIds([]);
      setSelectedDetails(null);
      setHoveredLocalId(null);
      setErrorMessage(null);
      setEmptyStateMessage(null);

      setLoadingProgress({
        active: true,
        percent: 3,
        stageLabel: 'Đang lấy thông tin mô hình IFC từ máy chủ…',
      });

      try {
        const metadata = await fetchBuildingIfcMetadata(buildingId, controller.signal);
        if (cancelled) return;

        setLoadingProgress({
          active: true,
          percent: 6,
          stageLabel: `Đang tải mô hình ${metadata.filename}…`,
        });

        let lastUpdateTime = 0;
        const bytes = await downloadIfcBytes(metadata.url, {
          expectedSize: metadata.size,
          signal: controller.signal,
          onProgress: (loadedBytes, totalBytes) => {
            if (cancelled) return;
            const now = performance.now();
            if (now - lastUpdateTime < 80 && loadedBytes < totalBytes) return;
            lastUpdateTime = now;

            if (totalBytes > 0) {
              const ratio = Math.min(1, loadedBytes / totalBytes);
              const mappedPercent = Math.round(6 + ratio * 34);
              setLoadingProgress({
                active: true,
                percent: mappedPercent,
                stageLabel: `Đang tải ${metadata.filename} (${formatMegabytes(loadedBytes)} / ${formatMegabytes(totalBytes)})…`,
              });
            } else {
              setLoadingProgress({
                active: true,
                percent: 22,
                stageLabel: `Đang tải ${metadata.filename} (${formatMegabytes(loadedBytes)})…`,
              });
            }
          },
        });

        if (cancelled || !sceneControllerRef.current) return;

        await sceneControllerRef.current.loadIfcBytes(bytes, metadata.filename, {
          progressStart: 40,
          progressEnd: 98,
        });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof IfcApiError) {
          if (err.code === 'aborted') return;
          if (err.code === 'not_found') {
            setEmptyStateMessage(err.message);
            setErrorMessage(null);
          } else {
            setErrorMessage(err.message);
          }
        } else {
          setErrorMessage('Đã xảy ra lỗi không xác định khi tải mô hình 3D từ máy chủ.');
        }

        setLoadingProgress({
          active: false,
          percent: 0,
          stageLabel: '',
        });
      }
    };

    void loadFromBackend();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [buildingId, controllerReady, reloadToken]);

  const handleModelLoaded = useCallback((payload: IfcModelLoadedPayload) => {
    setModelSummary(payload.summary);
    setSpatialTree(payload.spatialTree);
    setNodeByLocalId(payload.nodeByLocalId);
    setSelectedLocalId(null);
    setSelectedHighlightIds([]);
    setSelectedDetails(null);
    setHoveredLocalId(null);
    setEmptyStateMessage(null);
    setErrorMessage(null);
  }, []);

  const loadDetailsForLocalId = useCallback(async (localId: number | null) => {
    const seq = ++detailFetchSeqRef.current;
    if (localId === null) {
      setSelectedDetails(null);
      setIsLoadingDetails(false);
      return;
    }

    const model = sceneControllerRef.current?.getActiveModel();
    if (!model) {
      setSelectedDetails(null);
      setIsLoadingDetails(false);
      return;
    }

    setIsLoadingDetails(true);
    try {
      const details = await extractComponentDetails(model, localId);
      if (seq === detailFetchSeqRef.current) {
        setSelectedDetails(details);
      }
    } catch {
      if (seq === detailFetchSeqRef.current) {
        setSelectedDetails(null);
      }
    } finally {
      if (seq === detailFetchSeqRef.current) {
        setIsLoadingDetails(false);
      }
    }
  }, []);

  const handleViewportSelect = useCallback(
    (localId: number | null, highlightIds: number[]) => {
      setSelectedLocalId(localId);
      setSelectedHighlightIds(highlightIds);
      if (localId !== null) {
        setRightSidebarOpen(true);
      }
      void loadDetailsForLocalId(localId);
    },
    [loadDetailsForLocalId]
  );

  const resolveHighlightIdsForNode = useCallback((node: IfcSpatialNode): number[] => {
    if (node.descendantGeometryLocalIds.length > 0) {
      return node.descendantGeometryLocalIds;
    }
    return node.localId !== null ? [node.localId] : [];
  }, []);

  const handleTreeSelectNode = useCallback(
    (node: IfcSpatialNode) => {
      const highlightIds = resolveHighlightIdsForNode(node);
      setSelectedLocalId(node.localId);
      setSelectedHighlightIds(highlightIds);
      sceneControllerRef.current?.setSelectedIds(highlightIds, false);
      if (node.localId !== null) {
        setRightSidebarOpen(true);
      }
      void loadDetailsForLocalId(node.localId);
    },
    [loadDetailsForLocalId, resolveHighlightIdsForNode]
  );

  const handleTreeFocusNode = useCallback(
    (node: IfcSpatialNode) => {
      const highlightIds = resolveHighlightIdsForNode(node);
      setSelectedLocalId(node.localId);
      setSelectedHighlightIds(highlightIds);
      sceneControllerRef.current?.setSelectedIds(highlightIds, true);
      if (node.localId !== null) {
        setRightSidebarOpen(true);
      }
      void loadDetailsForLocalId(node.localId);
    },
    [loadDetailsForLocalId, resolveHighlightIdsForNode]
  );

  const handleFocusSelected = useCallback(() => {
    if (selectedHighlightIds.length > 0) {
      void sceneControllerRef.current?.focusLocalIds(selectedHighlightIds);
    } else if (selectedLocalId !== null) {
      const node = nodeByLocalId.get(selectedLocalId);
      const ids = node ? resolveHighlightIdsForNode(node) : [selectedLocalId];
      void sceneControllerRef.current?.focusLocalIds(ids);
    }
  }, [selectedHighlightIds, selectedLocalId, nodeByLocalId, resolveHighlightIdsForNode]);

  const handleClearSelection = useCallback(() => {
    detailFetchSeqRef.current += 1;
    setSelectedLocalId(null);
    setSelectedHighlightIds([]);
    setSelectedDetails(null);
    setIsLoadingDetails(false);
    sceneControllerRef.current?.setSelectedIds([], false);
  }, []);

  const hasModel = modelSummary !== null;

  return (
    <div
      className={
        embedded
          ? 'h-full w-full overflow-hidden flex flex-col bg-[#F4EFE6] text-[#2D221A]'
          : 'h-screen w-screen overflow-hidden flex flex-col bg-[#F4EFE6] text-[#2D221A]'
      }
    >
      {allowManualUpload && (
        <input
          ref={fileInputRef}
          type="file"
          accept=".ifc"
          onChange={handleFileInputChange}
          className="hidden"
          aria-label="Chọn tệp mô hình IFC từ máy tính"
        />
      )}

      <HeaderBar
        modelSummary={modelSummary}
        isLoading={loadingProgress.active}
        buildingName={buildingName}
        embedded={embedded}
        allowManualUpload={allowManualUpload}
        onRequestUpload={allowManualUpload ? handleRequestUpload : undefined}
        onRetryLoad={buildingId ? handleRetryLoad : undefined}
        onOpenFullscreen={onOpenFullscreen}
      />

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <LeftSidebar
          isOpen={leftSidebarOpen}
          onCloseMobile={() => setLeftSidebarOpen(false)}
          hasModel={hasModel}
          tree={spatialTree}
          selectedLocalId={selectedLocalId}
          hoveredLocalId={hoveredLocalId}
          onSelectNode={handleTreeSelectNode}
          onFocusNode={handleTreeFocusNode}
        />

        <Viewport3D
          hasModel={hasModel}
          loadingProgress={loadingProgress}
          errorMessage={errorMessage}
          emptyStateMessage={emptyStateMessage}
          allowManualUpload={allowManualUpload}
          onDismissError={() => setErrorMessage(null)}
          onErrorChange={setErrorMessage}
          onProgressChange={setLoadingProgress}
          onSelectLocalId={handleViewportSelect}
          onHoverChange={setHoveredLocalId}
          onModelLoaded={handleModelLoaded}
          onRequestUpload={allowManualUpload ? handleRequestUpload : undefined}
          onRetryLoad={buildingId ? handleRetryLoad : undefined}
          leftSidebarOpen={leftSidebarOpen}
          rightSidebarOpen={rightSidebarOpen}
          onToggleLeftSidebar={() => setLeftSidebarOpen((o) => !o)}
          onToggleRightSidebar={() => setRightSidebarOpen((o) => !o)}
          registerController={registerController}
        />

        <RightSidebar
          isOpen={rightSidebarOpen}
          onCloseMobile={() => setRightSidebarOpen(false)}
          hasModel={hasModel}
          isLoadingDetails={isLoadingDetails}
          details={selectedDetails}
          onFocusSelected={handleFocusSelected}
          onClearSelection={handleClearSelection}
        />
      </div>
    </div>
  );
};
