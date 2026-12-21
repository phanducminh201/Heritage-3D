import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  Database,
  Layers,
  Loader2,
  MousePointerClick,
  Ruler,
  Sliders,
  X,
} from 'lucide-react';
import { IfcComponentDetails } from '../../../types/ifc';

interface RightSidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  hasModel: boolean;
  isLoadingDetails: boolean;
  details: IfcComponentDetails | null;
  onFocusSelected: () => void;
  onClearSelection: () => void;
}

const MISSING_VALUE = 'Chưa có dữ liệu';

export const RightSidebar: React.FC<RightSidebarProps> = ({
  isOpen,
  onCloseMobile,
  hasModel,
  isLoadingDetails,
  details,
  onFocusSelected,
  onClearSelection,
}) => {
  const [showAllAttributes, setShowAllAttributes] = useState(false);

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Bảng thông tin cấu kiện IFC"
      className="absolute lg:static inset-y-0 right-0 z-30 w-76 xl:w-84 bg-[#FCF8F1] border-l border-[#E2D3B8] flex flex-col min-h-0 shrink-0 shadow-xl lg:shadow-none"
    >
      {/* Tiêu đề đóng ngăn kéo trên màn hình nhỏ */}
      <div className="flex lg:hidden items-center justify-between px-4 py-2.5 border-b border-[#E2D3B8] bg-[#F6EEE0]">
        <span className="text-xs font-semibold text-[#7A0C0C]">Thông tin cấu kiện BIM</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh bên phải"
          className="p-1 text-[#736250] hover:text-[#7A0C0C] rounded cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nội dung bảng thông tin */}
      <div className="flex-1 overflow-y-auto heritage-scroll p-3.5 lg:p-4">
        {!hasModel ? (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-3 py-8">
            <div className="w-11 h-11 rounded-lg bg-[#FFFDF9] border border-[#E2D3B8] flex items-center justify-center mb-3.5 shadow-xs">
              <Database className="w-5 h-5 text-[#B58237]" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#8A1414] mb-1.5">
              Thông tin cấu kiện IFC
            </h2>
            <p className="text-xs text-[#655544] leading-relaxed max-w-[250px]">
              Thông số kỹ thuật, vật liệu, khối lượng và bộ thuộc tính BIM sẽ hiển thị tại đây sau
              khi mô hình 3D được nạp xong.
            </p>
          </div>
        ) : isLoadingDetails ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center gap-3">
            <Loader2 className="w-5 h-5 text-[#8A1414] animate-spin" />
            <span className="text-xs text-[#655544]">
              Đang truy xuất thuộc tính IFC từ mô hình…
            </span>
          </div>
        ) : !details ? (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-3 py-8">
            <div className="w-11 h-11 rounded-lg bg-[#FFFDF9] border border-[#E2D3B8] flex items-center justify-center mb-3.5 shadow-xs">
              <MousePointerClick className="w-5 h-5 text-[#8A1414]" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#8A1414] mb-1.5">
              Chọn cấu kiện để xem BIM
            </h2>
            <p className="text-xs text-[#655544] leading-relaxed max-w-[250px] mb-5">
              Nhấp trực tiếp vào cấu kiện trên khung nhìn 3D hoặc chọn một mục trong cây cấu trúc
              IFC bên trái.
            </p>

            <div className="w-full text-left rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] p-3.5 space-y-2 text-xs">
              <div className="font-semibold text-[#7A0C0C] pb-1.5 border-b border-[#EFE5D4]">
                Thao tác chuột trực tiếp
              </div>
              <div className="flex justify-between gap-2 text-[#6F5E4D]">
                <span>Kéo chuột trái</span>
                <span className="text-[#2D221A] font-medium">Xoay tự do 360°</span>
              </div>
              <div className="flex justify-between gap-2 text-[#6F5E4D]">
                <span>Cuộn con lăn</span>
                <span className="text-[#2D221A] font-medium">Thu phóng tại trỏ</span>
              </div>
              <div className="flex justify-between gap-2 text-[#6F5E4D]">
                <span>Kéo chuột phải</span>
                <span className="text-[#2D221A] font-medium">Trượt ngang / dọc</span>
              </div>
              <div className="flex justify-between gap-2 text-[#6F5E4D]">
                <span>Nhấp / Nhấp đúp</span>
                <span className="text-[#2D221A] font-medium">Chọn / Tập trung</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Đầu mục cấu kiện */}
            <div className="space-y-1.5 pb-3.5 border-b border-[#E4D6BE]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#736250]">
                <span className="font-mono-tabular font-semibold text-[#9A6E32]">
                  ExpressID #{details.expressId}
                </span>
                <span>·</span>
                <span className="truncate font-medium text-[#4A3C30]">
                  {details.entityType ?? MISSING_VALUE}
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold text-[#8A1414] leading-tight break-words">
                {details.name ?? MISSING_VALUE}
              </h2>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onFocusSelected}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#8A1414] hover:bg-[#720D0D] rounded-md transition-colors cursor-pointer shadow-xs"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#F7D060]" />
                  <span>Tập trung góc nhìn</span>
                </button>
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="px-2.5 py-1.5 text-xs text-[#736250] hover:text-[#7A0C0C] transition-colors cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Thông tin định danh & thuộc tính cơ bản IFC */}
            <section className="space-y-2 pb-3.5 border-b border-[#E4D6BE]">
              <h3 className="text-xs font-semibold text-[#2D221A] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#A67536]" />
                <span>Thông tin định danh IFC</span>
              </h3>

              <dl className="space-y-2.5 text-xs rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] p-3">
                <div>
                  <dt className="text-[11px] text-[#7A6856]">GlobalId (GUID)</dt>
                  <dd className="text-[#2D221A] font-mono-tabular text-[11.5px] break-all mt-0.5">
                    {details.guid ?? MISSING_VALUE}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1.5 border-t border-[#F2E9DA]">
                  <div>
                    <dt className="text-[11px] text-[#7A6856]">ExpressID</dt>
                    <dd className="text-[#2D221A] font-mono-tabular font-medium mt-0.5">
                      {details.expressId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#7A6856]">Loại thực thể IFC</dt>
                    <dd className="text-[#2D221A] font-medium truncate mt-0.5">
                      {details.entityType ?? MISSING_VALUE}
                    </dd>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-[#F2E9DA]">
                  <dt className="text-[11px] text-[#7A6856]">Loại đối tượng (ObjectType)</dt>
                  <dd className="text-[#2D221A] break-words mt-0.5">
                    {details.objectType ?? MISSING_VALUE}
                  </dd>
                </div>

                <div className="pt-1.5 border-t border-[#F2E9DA]">
                  <dt className="text-[11px] text-[#7A6856]">Mô tả (Description)</dt>
                  <dd className="text-[#4A3C30] leading-relaxed break-words mt-0.5">
                    {details.description ?? MISSING_VALUE}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1.5 border-t border-[#F2E9DA]">
                  <div>
                    <dt className="text-[11px] text-[#7A6856]">Nhãn (Tag)</dt>
                    <dd className="text-[#2D221A] font-mono-tabular truncate mt-0.5">
                      {details.tag ?? MISSING_VALUE}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#7A6856]">Kiểu định sẵn</dt>
                    <dd className="text-[#2D221A] truncate mt-0.5">
                      {details.predefinedType ?? MISSING_VALUE}
                    </dd>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-[#F2E9DA]">
                  <dt className="text-[11px] text-[#7A6856]">Thuộc không gian</dt>
                  <dd className="text-[#2D221A] break-words mt-0.5">
                    {details.spatialParent ?? MISSING_VALUE}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Vật liệu */}
            <section className="space-y-2 pb-3.5 border-b border-[#E4D6BE]">
              <h3 className="text-xs font-semibold text-[#2D221A] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#A67536]" />
                <span>Vật liệu cấu tạo</span>
              </h3>

              {details.materials.length === 0 ? (
                <p className="text-xs text-[#7A6856]">{MISSING_VALUE}</p>
              ) : (
                <ul className="space-y-2">
                  {details.materials.map((mat, idx) => (
                    <li
                      key={`${mat.name}-${idx}`}
                      className="p-2.5 rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] space-y-1 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-[#2D221A] break-words">{mat.name}</span>
                        {mat.thickness && (
                          <span className="font-mono-tabular text-[11px] text-[#9A6E32] shrink-0">
                            {mat.thickness} m
                          </span>
                        )}
                      </div>
                      {(mat.category || mat.description || mat.source === 'type') && (
                        <div className="text-[11px] text-[#736250] space-y-0.5">
                          {mat.category && <div>Nhóm: {mat.category}</div>}
                          {mat.description && <div>{mat.description}</div>}
                          {mat.source === 'type' && (
                            <div className="text-[#9A6E32]">Kế thừa từ kiểu đối tượng</div>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Kích thước & Khối lượng tổng hợp */}
            <section className="space-y-2 pb-3.5 border-b border-[#E4D6BE]">
              <h3 className="text-xs font-semibold text-[#2D221A] flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-[#A67536]" />
                <span>Kích thước &amp; khối lượng</span>
              </h3>

              {details.dimensionsAndQuantities.length === 0 ? (
                <p className="text-xs text-[#7A6856]">{MISSING_VALUE}</p>
              ) : (
                <div className="rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] divide-y divide-[#F2E9DA]">
                  {details.dimensionsAndQuantities.map((dim, idx) => (
                    <div
                      key={`${dim.setName}-${dim.name}-${idx}`}
                      className="px-3 py-2 flex items-baseline justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[#4A3C30] font-medium truncate">{dim.name}</div>
                        <div className="text-[10.5px] text-[#8E7B67] truncate">{dim.setName}</div>
                      </div>
                      <span className="font-mono-tabular font-medium text-[#2D221A] shrink-0">
                        {dim.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Property Sets (Psets) */}
            <section className="space-y-2 pb-3.5 border-b border-[#E4D6BE]">
              <h3 className="text-xs font-semibold text-[#2D221A] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#A67536]" />
                <span>Bộ thuộc tính (Property Sets)</span>
              </h3>

              {details.propertySets.length === 0 ? (
                <p className="text-xs text-[#7A6856]">{MISSING_VALUE}</p>
              ) : (
                <div className="space-y-2">
                  {details.propertySets.map((pset) => (
                    <div
                      key={pset.id}
                      className="rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] overflow-hidden"
                    >
                      <div className="px-3 py-2 bg-[#F7F0E3] border-b border-[#EAE0CE] flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#7A0C0C] truncate">
                          {pset.name}
                        </span>
                        {pset.source === 'type' && (
                          <span className="text-[10px] text-[#9A6E32] shrink-0">Kiểu đối tượng</span>
                        )}
                      </div>
                      <div className="divide-y divide-[#F2E9DA]">
                        {pset.properties.map((prop, pIdx) => (
                          <div
                            key={`${prop.name}-${pIdx}`}
                            className="px-3 py-1.5 flex items-baseline justify-between gap-3 text-xs"
                          >
                            <span className="text-[#655544] break-words">{prop.name}</span>
                            <span className="text-[#2D221A] font-medium font-mono-tabular text-right break-words shrink-0 max-w-[55%]">
                              {prop.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quantity Sets (Qsets) */}
            <section className="space-y-2 pb-3.5 border-b border-[#E4D6BE]">
              <h3 className="text-xs font-semibold text-[#2D221A] flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-[#A67536]" />
                <span>Bộ khối lượng (Quantity Sets)</span>
              </h3>

              {details.quantitySets.length === 0 ? (
                <p className="text-xs text-[#7A6856]">{MISSING_VALUE}</p>
              ) : (
                <div className="space-y-2">
                  {details.quantitySets.map((qset) => (
                    <div
                      key={qset.id}
                      className="rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] overflow-hidden"
                    >
                      <div className="px-3 py-2 bg-[#F7F0E3] border-b border-[#EAE0CE] flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#7A0C0C] truncate">
                          {qset.name}
                        </span>
                        {qset.source === 'type' && (
                          <span className="text-[10px] text-[#9A6E32] shrink-0">Kiểu đối tượng</span>
                        )}
                      </div>
                      <div className="divide-y divide-[#F2E9DA]">
                        {qset.quantities.map((q, qIdx) => (
                          <div
                            key={`${q.name}-${qIdx}`}
                            className="px-3 py-1.5 flex items-baseline justify-between gap-3 text-xs"
                          >
                            <span className="text-[#655544] break-words">{q.name}</span>
                            <span className="text-[#2D221A] font-medium font-mono-tabular text-right shrink-0">
                              {q.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Mục mở rộng: Xem tất cả thuộc tính */}
            <section className="space-y-2">
              <button
                type="button"
                onClick={() => setShowAllAttributes((prev) => !prev)}
                aria-expanded={showAllAttributes}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#FFFDF9] hover:bg-[#F6EEE0] border border-[#DCC8A6] text-xs font-semibold text-[#2D221A] transition-colors cursor-pointer"
              >
                <span>Xem tất cả thuộc tính</span>
                <span className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#7A6856]">
                  <span>{details.allAttributes.length}</span>
                  {showAllAttributes ? (
                    <ChevronDown className="w-4 h-4 text-[#8A1414]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#8A7865]" />
                  )}
                </span>
              </button>

              {showAllAttributes && (
                <div className="rounded-lg bg-[#FFFDF9] border border-[#E4D6BE] divide-y divide-[#F2E9DA]">
                  {details.allAttributes.length === 0 ? (
                    <div className="px-3 py-2.5 text-xs text-[#7A6856]">{MISSING_VALUE}</div>
                  ) : (
                    details.allAttributes.map((attr, idx) => (
                      <div key={`${attr.section}-${attr.key}-${idx}`} className="px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#8E7B67]">
                          <span className="truncate">{attr.section}</span>
                          {attr.dataType && (
                            <span className="font-mono-tabular shrink-0">{attr.dataType}</span>
                          )}
                        </div>
                        <div className="font-medium text-[#4A3C30] mt-0.5 break-words">
                          {attr.key}
                        </div>
                        <div className="text-[#2D221A] font-mono-tabular text-[11.5px] mt-0.5 break-words">
                          {attr.value}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
