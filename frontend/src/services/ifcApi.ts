export interface IfcModelMetadata {
  filename: string;
  format: string;
  url: string;
  size: number;
}

interface BuildingIfcMetadataResponse {
  success: boolean;
  exists?: boolean;
  building_id?: string;
  building_name?: string;
  model?: IfcModelMetadata;
  error?: string;
}

export type IfcApiErrorCode = 'not_found' | 'network' | 'server' | 'aborted';

export class IfcApiError extends Error {
  public readonly code: IfcApiErrorCode;
  public readonly status?: number;

  constructor(message: string, code: IfcApiErrorCode, status?: number) {
    super(message);
    this.name = 'IfcApiError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

function resolveApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function fetchBuildingIfcMetadata(
  buildingId: string,
  signal?: AbortSignal
): Promise<IfcModelMetadata> {
  const endpoint = resolveApiUrl(`/api/buildings/${encodeURIComponent(buildingId)}/ifc`);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new IfcApiError('Đã hủy yêu cầu tải thông tin mô hình IFC.', 'aborted');
    }
    throw new IfcApiError(
      'Không thể kết nối đến máy chủ Backend cung cấp mô hình 3D. Vui lòng kiểm tra máy chủ Flask (cổng 5000) đã khởi động chưa.',
      'network'
    );
  }

  let data: BuildingIfcMetadataResponse | null = null;
  try {
    data = (await response.json()) as BuildingIfcMetadataResponse;
  } catch {
    data = null;
  }

  if (response.status === 404) {
    throw new IfcApiError(
      data?.error || 'Hiện chưa có tệp mô hình IFC 3D cho công trình này.',
      'not_found',
      404
    );
  }

  if (!response.ok || !data?.success || !data.model) {
    throw new IfcApiError(
      data?.error || `Máy chủ trả về lỗi khi lấy thông tin mô hình IFC (HTTP ${response.status}).`,
      'server',
      response.status
    );
  }

  return data.model;
}

export async function downloadIfcBytes(
  fileUrl: string,
  options?: {
    expectedSize?: number;
    signal?: AbortSignal;
    onProgress?: (loadedBytes: number, totalBytes: number) => void;
  }
): Promise<Uint8Array> {
  const endpoint = resolveApiUrl(fileUrl);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new IfcApiError('Đã hủy quá trình tải tệp IFC.', 'aborted');
    }
    throw new IfcApiError(
      'Không thể tải tệp mô hình IFC từ máy chủ Backend. Vui lòng thử lại.',
      'network'
    );
  }

  if (response.status === 404) {
    throw new IfcApiError('Tệp mô hình IFC không tồn tại trên máy chủ.', 'not_found', 404);
  }

  if (!response.ok) {
    throw new IfcApiError(
      `Không thể tải tệp mô hình IFC từ máy chủ (HTTP ${response.status}).`,
      'server',
      response.status
    );
  }

  const headerLength = Number(response.headers.get('Content-Length') || 0);
  const totalBytes = headerLength > 0 ? headerLength : options?.expectedSize || 0;

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    options?.onProgress?.(bytes.byteLength, totalBytes || bytes.byteLength);
    return bytes;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loadedBytes += value.byteLength;
        options?.onProgress?.(loadedBytes, totalBytes);
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new IfcApiError('Đã hủy quá trình tải tệp IFC.', 'aborted');
    }
    throw new IfcApiError('Quá trình truyền tải tệp IFC từ máy chủ bị gián đoạn.', 'network');
  }

  const combined = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return combined;
}
