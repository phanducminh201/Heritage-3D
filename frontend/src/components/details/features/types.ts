export type DetailFeatureId =
  | 'introduction'
  | 'images'
  | 'video'
  | 'research'
  | 'documents'
  | 'model3d';

export interface DetailFeatureDefinition {
  id: DetailFeatureId;
  label: string;
  /**
   * Độ dịch ngang (px) tính theo đường cong parabol chuẩn:
   * Tâm vòng tròn icon (cách mép trái nút 29px) khớp chính xác đường cong SVG `M 0 0 Q 160 298 0 596`.
   */
  arcOffsetPx: number;
}

/**
 * Danh sách 6 chức năng của Trang chi tiết theo đúng thứ tự quy định.
 */
export const DETAIL_FEATURES: DetailFeatureDefinition[] = [
  { id: 'introduction', label: 'Giới thiệu', arcOffsetPx: 15 },
  { id: 'images', label: 'Hình ảnh', arcOffsetPx: 38 },
  { id: 'video', label: 'Video', arcOffsetPx: 50 },
  { id: 'research', label: 'Nghiên cứu', arcOffsetPx: 50 },
  { id: 'documents', label: 'Tài liệu', arcOffsetPx: 38 },
  { id: 'model3d', label: 'Tương tác 3D', arcOffsetPx: 15 },
];
