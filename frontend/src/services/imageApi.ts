export type GalleryCategoryId = 'overview' | 'interior' | 'details' | 'condition';

export interface GalleryCategoryInfo {
  id: GalleryCategoryId;
  label: string;
  folder: string;
  count: number;
}

export interface GalleryImageItem {
  id: string;
  category: GalleryCategoryId;
  title: string;
  filename: string;
  description: string;
  order: number;
  is_featured: boolean;
  size: number;
  url: string;
}

export interface FeaturedGalleryImage {
  id: string;
  title: string;
  filename: string;
  description: string;
  size: number;
  url: string;
}

export interface BuildingGalleryResponse {
  success: boolean;
  building_id: string;
  building_name: string;
  total: number;
  categories: GalleryCategoryInfo[];
  featured: FeaturedGalleryImage | null;
  images: GalleryImageItem[];
  error?: string;
}

export type ImageApiErrorCode = 'not_found' | 'network' | 'server' | 'aborted';

export class ImageApiError extends Error {
  public readonly code: ImageApiErrorCode;
  public readonly status?: number;

  constructor(message: string, code: ImageApiErrorCode, status?: number) {
    super(message);
    this.name = 'ImageApiError';
    this.code = code;
    this.status = status;
  }
}

export const DEFAULT_GALLERY_CATEGORIES: GalleryCategoryInfo[] = [
  { id: 'overview', label: 'Toàn cảnh công trình', folder: 'overview', count: 0 },
  { id: 'interior', label: 'Không gian kiến trúc', folder: 'interior', count: 0 },
  { id: 'details', label: 'Chi tiết kiến trúc', folder: 'details', count: 0 },
  { id: 'condition', label: 'Hiện trạng công trình', folder: 'condition', count: 0 },
];

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

export function resolveImageApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function fetchBuildingImages(
  buildingId: string,
  signal?: AbortSignal
): Promise<BuildingGalleryResponse> {
  const endpoint = resolveImageApiUrl(`/api/buildings/${encodeURIComponent(buildingId)}/images`);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ImageApiError('Đã hủy yêu cầu tải danh sách hình ảnh.', 'aborted');
    }
    throw new ImageApiError(
      'Không thể kết nối đến máy chủ Backend cung cấp hình ảnh. Vui lòng kiểm tra máy chủ Flask (cổng 5000).',
      'network'
    );
  }

  let data: BuildingGalleryResponse | null = null;
  try {
    data = (await response.json()) as BuildingGalleryResponse;
  } catch {
    data = null;
  }

  if (response.status === 404) {
    throw new ImageApiError(
      data?.error || 'Hiện chưa có thư viện hình ảnh được đăng ký cho công trình này.',
      'not_found',
      404
    );
  }

  if (!response.ok || !data?.success) {
    throw new ImageApiError(
      data?.error || `Máy chủ trả về lỗi khi tải danh sách hình ảnh (HTTP ${response.status}).`,
      'server',
      response.status
    );
  }

  return {
    ...data,
    categories:
      Array.isArray(data.categories) && data.categories.length > 0
        ? data.categories
        : DEFAULT_GALLERY_CATEGORIES,
    images: Array.isArray(data.images)
      ? data.images.map((item) => ({
          ...item,
          url: resolveImageApiUrl(item.url),
        }))
      : [],
    featured: data.featured
      ? {
          ...data.featured,
          url: resolveImageApiUrl(data.featured.url),
        }
      : null,
  };
}
