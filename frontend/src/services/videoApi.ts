export interface VideoSourceInfo {
  originalTitle: string;
  author: string;
  platform: string;
  url: string;
}

export interface BuildingVideoData {
  buildingId: string;
  buildingName: string;
  videoUrl: string;
  filename: string;
  format: string;
  mimeType: string;
  size: number;
  videoTitle: string;
  description: string;
  source: VideoSourceInfo;
}

interface RawBuildingVideoResponse {
  success: boolean;
  exists?: boolean;
  building_id?: string;
  building_name?: string;
  video?: {
    filename: string;
    format: string;
    mime_type: string;
    size: number;
    url: string;
    title: string;
    description: string;
    source?: {
      original_title?: string;
      author?: string;
      platform?: string;
      url?: string;
    };
  };
  error?: string;
}

export type VideoApiErrorCode = 'not_found' | 'network' | 'server' | 'aborted';

export class VideoApiError extends Error {
  public readonly code: VideoApiErrorCode;
  public readonly status?: number;

  constructor(message: string, code: VideoApiErrorCode, status?: number) {
    super(message);
    this.name = 'VideoApiError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

export function resolveVideoApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getBuildingLocationVideoUrl(buildingId: string): string {
  return resolveVideoApiUrl(`/api/buildings/${encodeURIComponent(buildingId)}/video/location`);
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function fetchBuildingVideo(
  buildingId: string,
  signal?: AbortSignal
): Promise<BuildingVideoData> {
  const endpoint = resolveVideoApiUrl(`/api/buildings/${encodeURIComponent(buildingId)}/video`);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new VideoApiError('Đã hủy yêu cầu tải thông tin video.', 'aborted');
    }
    throw new VideoApiError(
      'Không thể kết nối đến máy chủ Backend cung cấp video. Vui lòng kiểm tra máy chủ Flask (cổng 5000).',
      'network'
    );
  }

  let data: RawBuildingVideoResponse | null = null;
  try {
    data = (await response.json()) as RawBuildingVideoResponse;
  } catch {
    data = null;
  }

  if (response.status === 404) {
    throw new VideoApiError(
      data?.error || 'Hiện chưa có video giới thiệu cho công trình này.',
      'not_found',
      404
    );
  }

  if (!response.ok || !data?.success || !data.video) {
    throw new VideoApiError(
      data?.error || `Máy chủ trả về lỗi khi tải thông tin video (HTTP ${response.status}).`,
      'server',
      response.status
    );
  }

  const rawSource = data.video.source;

  return {
    buildingId: data.building_id || buildingId,
    buildingName: data.building_name || data.video.title,
    videoUrl: resolveVideoApiUrl(data.video.url),
    filename: data.video.filename,
    format: data.video.format || 'mp4',
    mimeType: data.video.mime_type || 'video/mp4',
    size: data.video.size || 0,
    videoTitle: data.video.title,
    description: data.video.description,
    source: {
      originalTitle: (rawSource?.original_title || '').trim(),
      author: (rawSource?.author || '').trim(),
      platform: (rawSource?.platform || '').trim(),
      url: (rawSource?.url || '').trim(),
    },
  };
}
