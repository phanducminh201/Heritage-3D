export interface BuildingItem {
  id: string;
  name: string;
  location: string;
  period: string;
  description: string;
  thumbnail: string;
  /** Đánh dấu đây là dữ liệu mẫu minh họa phục vụ giai đoạn phát triển giao diện */
  isSampleData: boolean;
  /** Nhãn phân loại kiến trúc minh họa */
  architectureTag?: string;
  /** Đánh dấu công trình nổi bật (hiển thị nhãn "CÔNG TRÌNH NỔI BẬT") */
  featured?: boolean;
  /** Giai đoạn kiến trúc minh họa hiển thị riêng trên trang chi tiết */
  architecturalPhase?: string;
  /** Nội dung giá trị di sản minh họa cho khu vực nhấn mạnh trên trang chi tiết */
  heritageValue?: string;
}

/**
 * Thư mục ảnh minh họa hiện có trong `src/assets/images/`.
 * Khi có ảnh thực tế của từng công trình, chỉ cần thay thế đường dẫn tương ứng bên dưới.
 */
const IMAGE_PATHS = {
  nghenhLuongDinh: '/src/assets/images/thumbnail-nghenh_luong_dinh.jpg',
  roofTiles: '/src/assets/images/ref_roof_tiles_1797266690486.jpg',
  timberColumns: '/src/assets/images/ref_timber_columns_1797266689236.jpg',
  heritageDoors: '/src/assets/images/ref_heritage_doors_1797266689672.jpg',
  stoneFoundation: '/src/assets/images/ref_stone_foundation_1797266691268.jpg',
  timberTruss: '/src/assets/images/ref_timber_truss_1797266691238.jpg',
} as const;

/**
 * Dữ liệu mẫu minh họa cho Trang Home và Trang chi tiết.
 * LƯU Ý: Toàn bộ tên gọi, địa điểm, niên đại, mô tả và giá trị di sản dưới đây là dữ liệu minh họa
 * dùng để kiểm thử bố cục và luồng điều hướng, không phải hồ sơ di tích lịch sử đã xác minh.
 */
export const BUILDINGS: BuildingItem[] = [
  {
    id: 'nghenh-luong-dinh',
    name: 'Nghênh Lương Đình',
    location: 'Phía trước Phu Văn Lâu, bên bờ sông Hương',
    period: 'Được xây dựng vào năm 1826 (thời vua Minh Mạng thứ 7)',
    description:
      'Nghênh Lương Đình (tên gốc Nghênh Lương Tạ, 迎涼亭, nghĩa là đình đón gió mát) là nhà tạ cung đình thời Nguyễn bên bờ Bắc sông Hương, đường Lê Duẩn, thành phố Huế. Công trình nằm trên trục Kỳ Đài – Phu Văn Lâu – Nghênh Lương Đình – sông Hương – núi Ngự Bình, là nơi vua nghỉ chân, hóng mát và lên thuyền rồng. Từ năm 1918 đình còn là sân khấu diễn kịch, hát cho công chúng xem trong các ngày lễ lớn. Hình đình cùng Phu Văn Lâu được in ở mặt sau tờ polymer 50.000 đồng.',
    thumbnail: IMAGE_PATHS.nghenhLuongDinh,
    isSampleData: true,
    architectureTag: 'Nghênh Lương Đình',
    featured: true,
    architecturalPhase: 'Giai đoạn truyền thống',
    heritageValue:
      'Nội dung minh họa: Công trình thể hiện nét đặc trưng của kiến trúc mái ngói truyền thống với hệ bờ nóc, đầu đao và các chi tiết chạm khắc được lưu trữ dưới dạng dữ liệu số 3D.',
  },
  {
    id: 'cong-trinh-mau-02',
    name: 'Công trình mẫu 02 — Hàng hiên cột gỗ đá tảng',
    location: 'Khu di sản mẫu B (Dữ liệu minh họa)',
    period: 'Niên đại minh họa · Thế kỷ XVIII (Mẫu)',
    description:
      'Dữ liệu mẫu minh họa hệ cột gỗ lim đặt trên chân tảng đá đục chạm, thể hiện khả năng lưu giữ chi tiết bề mặt vật liệu qua quét laser 3D.',
    thumbnail: IMAGE_PATHS.timberColumns,
    isSampleData: true,
    architectureTag: 'Kết cấu gỗ & đá tảng',
    architecturalPhase: 'Kiến trúc gỗ cổ truyền',
    heritageValue:
      'Nội dung minh họa: Phản ánh kỹ thuật liên kết cột gỗ và chân tảng đá truyền thống, giúp bảo tồn nguyên trạng hình thái kết cấu và tỷ lệ kiến trúc qua mô hình số hóa.',
  },
  {
    id: 'cong-trinh-mau-03',
    name: 'Công trình mẫu 03 — Hệ cửa gỗ chạm khắc',
    location: 'Khu di sản mẫu C (Dữ liệu minh họa)',
    period: 'Niên đại minh họa · Thời kỳ cổ truyền (Mẫu)',
    description:
      'Dữ liệu mẫu minh họa hạng mục cửa gỗ hai cánh với hoa văn ô thoáng và khung tường vôi cổ, phục vụ trực quan hóa chi tiết kiến trúc 3D.',
    thumbnail: IMAGE_PATHS.heritageDoors,
    isSampleData: true,
    architectureTag: 'Mặt đứng & cửa cổ',
    architecturalPhase: 'Mỹ thuật trang trí cổ truyền',
    heritageValue:
      'Nội dung minh họa: Góp phần lưu giữ giá trị nghệ thuật chạm khắc thủ công trên bề mặt gỗ và bố cục mặt đứng đặc trưng của kiến trúc lịch sử.',
  },
  {
    id: 'cong-trinh-mau-04',
    name: 'Công trình mẫu 04 — Cổng vòm & bậc nền đá',
    location: 'Khu di sản mẫu D (Dữ liệu minh họa)',
    period: 'Niên đại minh họa · Thời kỳ đá khối (Mẫu)',
    description:
      'Dữ liệu mẫu minh họa khối cổng vòm xây đá hộc cùng hệ bậc cấp ngoài trời, minh họa bài toán đo vẽ hiện trạng kiến trúc bằng đám mây điểm.',
    thumbnail: IMAGE_PATHS.stoneFoundation,
    isSampleData: true,
    architectureTag: 'Kiến trúc đá khối',
    architecturalPhase: 'Kết cấu xây đá truyền thống',
    heritageValue:
      'Nội dung minh họa: Minh họa giá trị kỹ thuật xây ghép đá khối và tạo hình cổng vòm chịu lực, hỗ trợ nghiên cứu bảo tồn và đánh giá hiện trạng bề mặt vật liệu.',
  },
  {
    id: 'cong-trinh-mau-05',
    name: 'Công trình mẫu 05 — Hệ vì kèo gỗ nội thất',
    location: 'Khu di sản mẫu E (Dữ liệu minh họa)',
    period: 'Niên đại minh họa · Kiến trúc khung gỗ (Mẫu)',
    description:
      'Dữ liệu mẫu minh họa không gian nội thất hệ khung vì kèo gỗ liên kết mộng truyền thống, sẵn sàng gắn kết dữ liệu BIM/IFC ở giai đoạn chi tiết.',
    thumbnail: IMAGE_PATHS.timberTruss,
    isSampleData: true,
    architectureTag: 'Hệ khung vì kèo',
    architecturalPhase: 'Hệ kết cấu khung gỗ cổ',
    heritageValue:
      'Nội dung minh họa: Thể hiện tư duy tổ chức không gian và hệ thống liên kết mộng gỗ tinh xảo, là tư liệu trực quan quan trọng cho công tác nghiên cứu và trùng tu.',
  },
  {
    id: 'cong-trinh-mau-06',
    name: 'Công trình mẫu 06 — Cụm hiên đình cổ (Mẫu)',
    location: 'Khu di sản mẫu F (Dữ liệu minh họa)',
    period: 'Niên đại minh họa · Giai đoạn bảo tồn (Mẫu)',
    description:
      'Dữ liệu mẫu minh họa tổ hợp hiên mái và hành lang cột trụ phục vụ kiểm tra bố cục nhiều thẻ công trình trên Trang Home.',
    thumbnail: IMAGE_PATHS.timberColumns,
    isSampleData: true,
    architectureTag: 'Tổ hợp kiến trúc mẫu',
    architecturalPhase: 'Giai đoạn bảo tồn (Mẫu)',
    heritageValue:
      'Nội dung minh họa: Cho thấy sự hài hòa giữa không gian hiên mở, hàng cột gỗ và cảnh quan sân vườn trong tổng thể kiến trúc di sản truyền thống.',
  },
];

export const FEATURED_BUILDING: BuildingItem = BUILDINGS[0];

export function getBuildingById(id: string): BuildingItem | undefined {
  return BUILDINGS.find((item) => item.id === id);
}
