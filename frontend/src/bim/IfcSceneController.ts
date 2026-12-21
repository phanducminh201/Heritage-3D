import '@thatopen/fragments/inline';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as OBC from '@thatopen/components';
import * as FRAGS from '@thatopen/fragments';
import * as WEBIFC from 'web-ifc';
import {
  IfcHoverPayload,
  IfcLoadingProgress,
  IfcModelSummary,
  IfcSpatialNode,
} from '../types/ifc';
import { buildSpatialTree } from './ifcPropertyParser';

export interface IfcModelLoadedPayload {
  summary: IfcModelSummary;
  spatialTree: IfcSpatialNode[];
  nodeByLocalId: Map<number, IfcSpatialNode>;
}

export interface IfcSceneControllerCallbacks {
  onSelectLocalId: (localId: number | null, highlightIds: number[]) => void;
  onHoverComponent: (hover: IfcHoverPayload | null) => void;
  onProgressChange: (progress: IfcLoadingProgress) => void;
  onError: (message: string | null) => void;
  onContextLostChange: (lost: boolean) => void;
  onModelLoaded: (payload: IfcModelLoadedPayload) => void;
}

const INITIAL_CAMERA_POS = new THREE.Vector3(14, 9.5, 16);
const INITIAL_TARGET = new THREE.Vector3(0, 2, 0);

const SELECTION_MATERIAL: FRAGS.MaterialDefinition = {
  color: new THREE.Color(0xc58b38),
  renderedFaces: FRAGS.RenderedFaces.TWO,
  opacity: 1,
  transparent: false,
};

const HOVER_MATERIAL: FRAGS.MaterialDefinition = {
  color: new THREE.Color(0x3a6e9c),
  renderedFaces: FRAGS.RenderedFaces.TWO,
  opacity: 1,
  transparent: false,
};

function parseIfcSchemaFromBytes(bytes: Uint8Array): { valid: boolean; schema: string | null } {
  const sampleLen = Math.min(bytes.length, 8192);
  let headerText = '';
  for (let i = 0; i < sampleLen; i++) {
    const c = bytes[i];
    if (c >= 9 && c <= 126) headerText += String.fromCharCode(c);
  }
  const hasStepHeader = /ISO-10303-21/i.test(headerText) || /HEADER\s*;/i.test(headerText);
  if (!hasStepHeader) {
    return { valid: false, schema: null };
  }
  const schemaMatch = headerText.match(/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/i);
  return {
    valid: true,
    schema: schemaMatch ? schemaMatch[1].trim() : null,
  };
}

export class IfcSceneController {
  private container: HTMLElement;
  private callbacks: IfcSceneControllerCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget;

  private modelContainer = new THREE.Group();
  private groundGroup = new THREE.Group();
  private gridHelper: THREE.GridHelper;
  private selectionBoxHelper: THREE.Box3Helper | null = null;
  private keyLight: THREE.DirectionalLight;

  private components: OBC.Components;
  private fragments: OBC.FragmentsManager;
  private ifcLoader: OBC.IfcLoader;
  private engineReadyPromise: Promise<void> | null = null;

  private activeModel: FRAGS.FragmentsModel | null = null;
  private handleTileUpdate = (): void => {
    this.requestRender();
  };
  private nodeByLocalId = new Map<number, IfcSpatialNode>();
  private allGeometryIds: number[] = [];

  private selectedIds: number[] = [];
  private hoveredId: number | null = null;
  private appliedSelectionIds: number[] = [];
  private appliedHoverIds: number[] = [];
  private highlightSeq = 0;

  private isPointerDown = false;
  private pointerDownPos = new THREE.Vector2();
  private pointerDownButton = -1;
  private lastHoverRaycastTime = 0;
  private hoverRaycastInFlight = false;

  private cameraAnimActive = false;
  private camTargetPos = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();
  private defaultCameraPos = INITIAL_CAMERA_POS.clone();
  private defaultTarget = INITIAL_TARGET.clone();
  private lastFrameTime = performance.now();

  private fragmentsUpdateTimer: number | null = null;
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;
  private loadSeq = 0;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: IfcSceneControllerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';

    container.appendChild(this.renderer.domElement);

    // Warm museum architectural daylight studio backdrop
    this.scene = new THREE.Scene();
    const bgHex = 0xf4efe6;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.0022);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    this.camera.position.copy(INITIAL_CAMERA_POS);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x9aa3ad, 0.95);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff6ea, 1.85);
    this.keyLight.position.set(24, 34, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 160;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const fillLight = new THREE.DirectionalLight(0xc8daf0, 0.85);
    fillLight.position.set(-22, 16, -14);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe8d0aa, 0.45);
    rimLight.position.set(0, 12, -24);
    this.scene.add(rimLight);

    this.gridHelper = new THREE.GridHelper(60, 60, 0xc7b9a3, 0xe0d6c6);
    this.gridHelper.position.y = -0.01;
    (this.gridHelper.material as THREE.Material).transparent = true;
    (this.gridHelper.material as THREE.Material).opacity = 0.65;
    this.groundGroup.add(this.gridHelper);

    this.scene.add(this.groundGroup);
    this.scene.add(this.modelContainer);

    // OrbitControls — Permanently active default mouse controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.controls.zoomToCursor = true;
    this.controls.screenSpacePanning = true;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.85;
    this.controls.panSpeed = 0.9;
    this.controls.zoomSpeed = 1.05;
    this.controls.minPolarAngle = 0.04;
    this.controls.maxPolarAngle = Math.PI - 0.04;
    this.controls.minDistance = 0.5;
    this.controls.maxDistance = 600;
    this.controls.target.copy(INITIAL_TARGET);
    this.controls.update();

    this.controls.addEventListener('start', this.handleControlsStart);
    this.controls.addEventListener('change', this.handleControlsChange);
    this.controls.addEventListener('end', this.handleControlsEnd);

    // Initialize That Open Components
    this.components = new OBC.Components();
    this.fragments = this.components.get(OBC.FragmentsManager);
    this.ifcLoader = this.components.get(OBC.IfcLoader);
    this.components.init();

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('dblclick', this.handleDoubleClick);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.requestRender();
  }

  private async ensureEngineReady(): Promise<void> {
    if (this.engineReadyPromise) return this.engineReadyPromise;

    this.engineReadyPromise = (async () => {
      const workerUrl = await OBC.FragmentsManager.getWorker();
      if (!this.fragments.initialized) {
        this.fragments.init(workerUrl);
      }
      const wasmUrl = new URL('wasm/', window.location.origin + import.meta.env.BASE_URL).href;
      await this.ifcLoader.setup({
        autoSetWasm: false,
        wasm: {
          path: wasmUrl,
          absolute: true,
          logLevel: WEBIFC.LogLevel.LOG_LEVEL_OFF,
        },
        webIfc: {
          COORDINATE_TO_ORIGIN: true,
        },
      });
    })();

    try {
      await this.engineReadyPromise;
    } catch (err) {
      this.engineReadyPromise = null;
      throw err;
    }
  }

  public async loadIfcFile(file: File): Promise<void> {
    this.callbacks.onError(null);

    if (!file.name.toLowerCase().endsWith('.ifc')) {
      this.callbacks.onError('Chỉ hỗ trợ tệp mô hình BIM định dạng .ifc.');
      return;
    }

    this.callbacks.onProgressChange({
      active: true,
      percent: 4,
      stageLabel: `Đang đọc tệp ${file.name}…`,
    });

    try {
      const arrayBuffer = await file.arrayBuffer();
      if (this.disposed) return;
      await this.loadIfcBytes(new Uint8Array(arrayBuffer), file.name, {
        progressStart: 8,
        progressEnd: 98,
      });
    } catch {
      if (!this.disposed) {
        this.callbacks.onError('Không thể đọc dữ liệu từ tệp IFC đã chọn.');
        this.callbacks.onProgressChange({ active: false, percent: 0, stageLabel: '' });
      }
    }
  }

  public async loadIfcBytes(
    bytes: Uint8Array,
    fileName: string,
    options?: { progressStart?: number; progressEnd?: number }
  ): Promise<void> {
    const currentSeq = ++this.loadSeq;
    const progressStart = options?.progressStart ?? 8;
    const progressEnd = options?.progressEnd ?? 98;
    const progressSpan = Math.max(10, progressEnd - progressStart);

    const mapStagePercent = (fraction: number): number =>
      Math.min(progressEnd, Math.max(progressStart, Math.round(progressStart + fraction * progressSpan)));

    this.callbacks.onError(null);

    try {
      if (bytes.byteLength === 0) {
        throw new Error('Tệp IFC trống, không có dữ liệu để xử lý.');
      }

      const { valid, schema } = parseIfcSchemaFromBytes(bytes);
      if (!valid) {
        throw new Error(
          'Tệp không đúng cấu trúc IFC chuẩn STEP (ISO-10303-21). Vui lòng kiểm tra lại tệp .ifc.'
        );
      }

      this.callbacks.onProgressChange({
        active: true,
        percent: mapStagePercent(0.05),
        stageLabel: 'Đang khởi tạo bộ giải mã WebAssembly & trình xử lý BIM…',
      });

      await this.ensureEngineReady();
      if (this.disposed || currentSeq !== this.loadSeq) return;

      // Release resources from any previously loaded model before processing the new one
      await this.disposeActiveModel();
      if (this.disposed || currentSeq !== this.loadSeq) return;

      const modelId = `ifc-${Date.now()}`;
      const model = await this.ifcLoader.load(bytes, true, modelId, {
        instanceCallback: (importer) => {
          importer.parseOnce = true;
          importer.includeMaterialProperties = true;
          importer.doubleSidedMaterials = true;
        },
        processData: {
          progressCallback: (rawProgress, data) => {
            if (this.disposed || currentSeq !== this.loadSeq) return;
            const mappedPercent = mapStagePercent(0.08 + rawProgress * 0.78);
            let stageLabel = 'Đang xử lý dữ liệu mô hình IFC…';
            if (data.process === 'geometries') {
              stageLabel = 'Đang phân tích và tạo hình học 3D IFC…';
            } else if (data.process === 'attributes') {
              stageLabel = 'Đang trích xuất thuộc tính & bộ thông số Pset/Qset…';
            } else if (data.process === 'relations') {
              stageLabel = 'Đang liên kết cấu trúc không gian & vật liệu…';
            } else if (data.process === 'conversion') {
              stageLabel = 'Đang tối ưu dữ liệu hiển thị 3D…';
            }
            this.callbacks.onProgressChange({
              active: true,
              percent: mappedPercent,
              stageLabel,
            });
          },
        },
      });

      if (this.disposed || currentSeq !== this.loadSeq) {
        await this.fragments.core.disposeModel(model.modelId);
        return;
      }

      this.callbacks.onProgressChange({
        active: true,
        percent: mapStagePercent(0.9),
        stageLabel: 'Đang nạp hình học vào khung nhìn 3D…',
      });

      this.activeModel = model;
      this.modelContainer.add(model.object);
      model.useCamera(this.camera);

      model.tiles.onItemSet.add(this.handleTileUpdate);
      model.tiles.onItemDeleted.add(this.handleTileUpdate);

      this.callbacks.onProgressChange({
        active: true,
        percent: mapStagePercent(0.96),
        stageLabel: 'Đang dựng cây phân cấp không gian & chỉ mục cấu kiện…',
      });

      const [treeResult, categories, allIds] = await Promise.all([
        buildSpatialTree(model),
        model.getCategories(),
        model.getLocalIds(),
      ]);

      if (this.disposed || currentSeq !== this.loadSeq) return;

      this.nodeByLocalId = treeResult.nodeByLocalId;
      this.allGeometryIds = treeResult.allGeometryIds;

      await this.fitToModel(false);
      await this.fragments.core.update(true);
      this.requestRender();

      this.callbacks.onModelLoaded({
        summary: {
          fileName,
          fileSizeBytes: bytes.byteLength,
          schema,
          totalItemsCount: allIds.length,
          geometryItemsCount: treeResult.allGeometryIds.length,
          categoriesCount: categories.length,
        },
        spatialTree: treeResult.roots,
        nodeByLocalId: treeResult.nodeByLocalId,
      });
    } catch (err) {
      if (this.disposed || currentSeq !== this.loadSeq) return;
      const fallbackMsg =
        'Không thể xử lý tệp IFC này. Tệp có thể bị lỗi cấu trúc hoặc chứa định dạng hình học chưa hỗ trợ.';
      const msg = err instanceof Error && /Tệp|định dạng|ISO-10303/i.test(err.message)
        ? err.message
        : fallbackMsg;
      this.callbacks.onError(msg);
    } finally {
      if (!this.disposed && currentSeq === this.loadSeq) {
        this.callbacks.onProgressChange({
          active: false,
          percent: 100,
          stageLabel: '',
        });
      }
    }
  }

  public getActiveModel(): FRAGS.FragmentsModel | null {
    return this.activeModel;
  }

  private async disposeActiveModel(): Promise<void> {
    this.highlightSeq += 1;
    this.selectedIds = [];
    this.hoveredId = null;
    this.appliedSelectionIds = [];
    this.appliedHoverIds = [];
    this.nodeByLocalId.clear();
    this.allGeometryIds = [];
    this.callbacks.onHoverComponent(null);
    this.disposeSelectionBox();

    const prev = this.activeModel;
    this.activeModel = null;
    if (prev) {
      prev.tiles.onItemSet.remove(this.handleTileUpdate);
      prev.tiles.onItemDeleted.remove(this.handleTileUpdate);
      prev.object.removeFromParent();
      try {
        await this.fragments.core.disposeModel(prev.modelId);
      } catch {
        // Ignore disposal error if model already disposed
      }
    }

    while (this.modelContainer.children.length > 0) {
      this.modelContainer.remove(this.modelContainer.children[0]);
    }

    try {
      this.ifcLoader.cleanUp();
    } catch {
      // Ignore cleanup errors
    }

    this.renderer.renderLists.dispose();
    this.requestRender();
  }

  private disposeSelectionBox(): void {
    if (this.selectionBoxHelper) {
      this.scene.remove(this.selectionBoxHelper);
      this.selectionBoxHelper.geometry.dispose();
      (this.selectionBoxHelper.material as THREE.Material).dispose();
      this.selectionBoxHelper = null;
    }
  }

  private async getModelBounds(): Promise<THREE.Box3> {
    const model = this.activeModel;
    if (!model) return new THREE.Box3();

    try {
      if (this.allGeometryIds.length > 0) {
        const box = await model.getMergedBox(this.allGeometryIds);
        if (box && !box.isEmpty()) return box;
      }
    } catch {
      // Fall back to model.box / Object3D bounds
    }

    if (model.box && !model.box.isEmpty()) {
      const worldBox = model.box.clone().applyMatrix4(model.object.matrixWorld);
      if (!worldBox.isEmpty()) return worldBox;
    }

    model.object.updateWorldMatrix(true, true);
    return new THREE.Box3().setFromObject(model.object);
  }

  public async fitToModel(animate = true): Promise<void> {
    if (!this.activeModel) {
      this.defaultCameraPos.copy(INITIAL_CAMERA_POS);
      this.defaultTarget.copy(INITIAL_TARGET);
      this.resetCamera(animate);
      return;
    }

    const box = await this.getModelBounds();
    if (box.isEmpty()) {
      this.defaultCameraPos.copy(INITIAL_CAMERA_POS);
      this.defaultTarget.copy(INITIAL_TARGET);
      this.resetCamera(animate);
      return;
    }

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const sphereRadius = Math.max(size.length() * 0.5, 1.5);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const fitDist = (sphereRadius / Math.sin(fovRad * 0.5)) * 1.12;

    const dir = new THREE.Vector3(0.72, 0.44, 0.78).normalize();
    this.defaultTarget.copy(center);
    this.defaultCameraPos.copy(center).addScaledVector(dir, fitDist);

    // Adjust camera near/far & controls distance limits to match model scale
    this.camera.near = Math.max(sphereRadius * 0.002, 0.05);
    this.camera.far = Math.max(fitDist * 14, 1500);
    this.camera.updateProjectionMatrix();

    this.controls.minDistance = Math.max(sphereRadius * 0.03, 0.25);
    this.controls.maxDistance = Math.max(fitDist * 6, 400);

    // Update ground grid and fog to fit building scale cleanly
    const gridSpan = Math.max(Math.ceil(Math.max(size.x, size.z) * 2.2), 24);
    this.gridHelper.position.y = box.min.y - 0.02;
    const gridScale = gridSpan / 60;
    this.gridHelper.scale.set(gridScale, 1, gridScale);
    this.scene.fog = new THREE.FogExp2(0xe9edf2, Math.min(0.012, 0.28 / Math.max(fitDist, 20)));

    // Reposition key light shadow frustum around model
    const shadowHalf = Math.max(sphereRadius * 1.35, 12);
    this.keyLight.position.set(
      center.x + shadowHalf * 0.9,
      center.y + shadowHalf * 1.4,
      center.z + shadowHalf * 0.85
    );
    this.keyLight.target.position.copy(center);
    this.keyLight.target.updateMatrixWorld();
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = shadowHalf * 5;
    this.keyLight.shadow.camera.left = -shadowHalf;
    this.keyLight.shadow.camera.right = shadowHalf;
    this.keyLight.shadow.camera.top = shadowHalf;
    this.keyLight.shadow.camera.bottom = -shadowHalf;
    this.keyLight.shadow.camera.updateProjectionMatrix();

    this.resetCamera(animate);
  }

  public resetCamera(animate = true): void {
    if (!animate || this.isSoftwareGl) {
      this.cameraAnimActive = false;
      this.camera.position.copy(this.defaultCameraPos);
      this.controls.target.copy(this.defaultTarget);
      this.controls.update();
      this.scheduleFragmentsUpdate(true);
      this.requestRender();
      return;
    }
    this.camTargetPos.copy(this.defaultCameraPos);
    this.camTargetLook.copy(this.defaultTarget);
    this.startCameraTransition();
  }

  public async focusLocalIds(localIds: number[]): Promise<void> {
    const model = this.activeModel;
    if (!model || localIds.length === 0) return;

    try {
      const box = await model.getMergedBox(localIds);
      if (!box || box.isEmpty()) return;

      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const radius = Math.max(size.length() * 0.5, 0.8);
      const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const dist = Math.max((radius / Math.sin(fovRad * 0.5)) * 1.25, this.controls.minDistance * 2.5);

      const viewDir = this.camera.position.clone().sub(this.controls.target);
      if (viewDir.lengthSq() < 0.0001) viewDir.set(0.65, 0.42, 0.72);
      viewDir.normalize();

      this.camTargetLook.copy(center);
      this.camTargetPos.copy(center).addScaledVector(viewDir, dist);
      this.startCameraTransition();
    } catch {
      // Ignore if item has no geometry bounds
    }
  }

  public setSelectedIds(localIds: number[], focus = false): void {
    const cleanIds = Array.from(new Set(localIds.filter((id) => Number.isFinite(id))));
    this.selectedIds = cleanIds;
    void this.syncHighlightState();
    if (focus && cleanIds.length > 0) {
      void this.focusLocalIds(cleanIds);
    }
  }

  public setGridVisible(visible: boolean): void {
    this.gridHelper.visible = visible;
    this.requestRender();
  }

  private async syncHighlightState(): Promise<void> {
    const seq = ++this.highlightSeq;
    const model = this.activeModel;
    if (!model) {
      this.disposeSelectionBox();
      this.requestRender();
      return;
    }

    const selectedSet = new Set(this.selectedIds);
    const nextHoverIds =
      this.hoveredId !== null && !selectedSet.has(this.hoveredId) ? [this.hoveredId] : [];
    const nextSelectIds = this.selectedIds;

    const prevUnion = Array.from(new Set([...this.appliedSelectionIds, ...this.appliedHoverIds]));
    const nextUnionSet = new Set([...nextSelectIds, ...nextHoverIds]);
    const toReset = prevUnion.filter((id) => !nextUnionSet.has(id));

    try {
      if (toReset.length > 0) {
        await model.resetHighlight(toReset);
        if (seq !== this.highlightSeq || this.activeModel !== model) return;
      }

      if (nextHoverIds.length > 0) {
        await model.highlight(nextHoverIds, HOVER_MATERIAL);
        if (seq !== this.highlightSeq || this.activeModel !== model) return;
      }

      if (nextSelectIds.length > 0) {
        await model.highlight(nextSelectIds, SELECTION_MATERIAL);
        if (seq !== this.highlightSeq || this.activeModel !== model) return;
      }

      this.appliedSelectionIds = [...nextSelectIds];
      this.appliedHoverIds = [...nextHoverIds];

      this.disposeSelectionBox();
      if (nextSelectIds.length > 0) {
        try {
          const box = await model.getMergedBox(nextSelectIds);
          if (seq !== this.highlightSeq || this.activeModel !== model) return;
          if (box && !box.isEmpty()) {
            const margin = Math.max(box.getSize(new THREE.Vector3()).length() * 0.015, 0.03);
            box.expandByScalar(margin);
            this.selectionBoxHelper = new THREE.Box3Helper(box, new THREE.Color(0x9a6e32));
            this.scene.add(this.selectionBoxHelper);
          }
        } catch {
          // Skip selection box if item is abstract/non-geometric
        }
      }

      await this.fragments.core.update(true);
      this.requestRender();
    } catch {
      // Ignore highlight errors on rapid model switch
    }
  }

  private startCameraTransition(): void {
    if (this.isSoftwareGl) {
      this.camera.position.copy(this.camTargetPos);
      this.controls.target.copy(this.camTargetLook);
      this.controls.update();
      this.scheduleFragmentsUpdate(true);
      this.requestRender();
      return;
    }
    this.cameraAnimActive = true;
    this.lastFrameTime = performance.now();
    this.requestRender();
  }

  private async raycastAtClientPoint(
    clientX: number,
    clientY: number
  ): Promise<FRAGS.RaycastResult | null> {
    const model = this.activeModel;
    if (!model) return null;
    try {
      return await model.raycast({
        camera: this.camera,
        mouse: new THREE.Vector2(clientX, clientY),
        dom: this.renderer.domElement,
      });
    } catch {
      return null;
    }
  }

  private resolveHighlightIdsForLocalId(localId: number): number[] {
    const node = this.nodeByLocalId.get(localId);
    if (node && node.descendantGeometryLocalIds.length > 0) {
      return node.descendantGeometryLocalIds;
    }
    return [localId];
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.isPointerDown = true;
    this.pointerDownButton = e.button;
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.callbacks.onHoverComponent(null);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isPointerDown || !this.activeModel) return;

    const now = performance.now();
    if (now - this.lastHoverRaycastTime < 45 || this.hoverRaycastInFlight) return;
    this.lastHoverRaycastTime = now;
    this.hoverRaycastInFlight = true;

    const clientX = e.clientX;
    const clientY = e.clientY;
    const modelRef = this.activeModel;

    void this.raycastAtClientPoint(clientX, clientY)
      .then((hit) => {
        if (this.disposed || this.isPointerDown || this.activeModel !== modelRef) return;
        if (hit && typeof hit.localId === 'number') {
          this.renderer.domElement.style.cursor = 'pointer';
          if (this.hoveredId !== hit.localId) {
            this.hoveredId = hit.localId;
            void this.syncHighlightState();
          }
          const node = this.nodeByLocalId.get(hit.localId);
          this.callbacks.onHoverComponent({
            localId: hit.localId,
            name: node?.name ?? `Cấu kiện #${hit.localId}`,
            entityType: node?.category ?? null,
            x: clientX,
            y: clientY,
          });
        } else {
          this.renderer.domElement.style.cursor = 'grab';
          if (this.hoveredId !== null) {
            this.hoveredId = null;
            void this.syncHighlightState();
          }
          this.callbacks.onHoverComponent(null);
        }
      })
      .finally(() => {
        this.hoverRaycastInFlight = false;
      });
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const wasLeftButton = this.pointerDownButton === 0;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    this.isPointerDown = false;
    this.pointerDownButton = -1;
    this.renderer.domElement.style.cursor = 'grab';

    if (wasLeftButton && dist <= 5 && this.activeModel) {
      const modelRef = this.activeModel;
      void this.raycastAtClientPoint(e.clientX, e.clientY).then((hit) => {
        if (this.disposed || this.activeModel !== modelRef) return;
        if (hit && typeof hit.localId === 'number') {
          const highlightIds = this.resolveHighlightIdsForLocalId(hit.localId);
          this.setSelectedIds(highlightIds, false);
          this.callbacks.onSelectLocalId(hit.localId, highlightIds);
        } else {
          this.setSelectedIds([], false);
          this.callbacks.onSelectLocalId(null, []);
        }
      });
    }
  };

  private handlePointerLeave = (): void => {
    this.isPointerDown = false;
    this.pointerDownButton = -1;
    if (this.hoveredId !== null) {
      this.hoveredId = null;
      void this.syncHighlightState();
    }
    this.callbacks.onHoverComponent(null);
  };

  private handleDoubleClick = (e: MouseEvent): void => {
    if (!this.activeModel) return;
    const modelRef = this.activeModel;
    void this.raycastAtClientPoint(e.clientX, e.clientY).then((hit) => {
      if (this.disposed || this.activeModel !== modelRef) return;
      if (hit && typeof hit.localId === 'number') {
        const highlightIds = this.resolveHighlightIdsForLocalId(hit.localId);
        this.setSelectedIds(highlightIds, true);
        this.callbacks.onSelectLocalId(hit.localId, highlightIds);
      }
    });
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleControlsStart = (): void => {
    this.cameraAnimActive = false;
    this.renderer.domElement.style.cursor = 'grabbing';
  };

  private handleControlsChange = (): void => {
    this.scheduleFragmentsUpdate(false);
    this.requestRender();
  };

  private handleControlsEnd = (): void => {
    this.renderer.domElement.style.cursor = 'grab';
    this.scheduleFragmentsUpdate(true);
  };

  private scheduleFragmentsUpdate(immediate: boolean): void {
    if (this.disposed || !this.activeModel) return;
    if (immediate) {
      if (this.fragmentsUpdateTimer !== null) {
        window.clearTimeout(this.fragmentsUpdateTimer);
        this.fragmentsUpdateTimer = null;
      }
      void this.fragments.core.update(true).then(() => this.requestRender());
      return;
    }
    if (this.fragmentsUpdateTimer !== null) return;
    this.fragmentsUpdateTimer = window.setTimeout(() => {
      this.fragmentsUpdateTimer = null;
      if (this.disposed || !this.activeModel) return;
      void this.fragments.core.update().then(() => this.requestRender());
    }, 85);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLostChange(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLostChange(false);
    this.requestRender();
  };

  public handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public requestRender = (): void => {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
      this.lastFrameTime = now;

      let keepAnimating = false;
      if (this.cameraAnimActive) {
        const lambda = 7.5;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camTargetPos.x, lambda, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camTargetPos.y, lambda, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camTargetPos.z, lambda, dt);
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camTargetLook.x, lambda, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camTargetLook.y, lambda, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camTargetLook.z, lambda, dt);

        const posThreshold = Math.max(this.controls.target.distanceToSquared(this.camera.position) * 1e-6, 0.0005);
        if (
          this.camera.position.distanceToSquared(this.camTargetPos) < posThreshold &&
          this.controls.target.distanceToSquared(this.camTargetLook) < posThreshold
        ) {
          this.camera.position.copy(this.camTargetPos);
          this.controls.target.copy(this.camTargetLook);
          this.cameraAnimActive = false;
          this.scheduleFragmentsUpdate(true);
        } else {
          keepAnimating = true;
        }
      }

      const dampingChanged = this.controls.update();
      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || keepAnimating || (this.controls.enableDamping && dampingChanged)) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  };

  public dispose(): void {
    this.disposed = true;
    this.loadSeq += 1;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.fragmentsUpdateTimer !== null) {
      window.clearTimeout(this.fragmentsUpdateTimer);
      this.fragmentsUpdateTimer = null;
    }

    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.removeEventListener('change', this.handleControlsChange);
    this.controls.removeEventListener('end', this.handleControlsEnd);
    this.controls.dispose();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('dblclick', this.handleDoubleClick);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    void this.disposeActiveModel().finally(() => {
      try {
        this.components.dispose();
      } catch {
        // Ignore component disposal warnings
      }
    });

    this.envRT.dispose();

    this.groundGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
