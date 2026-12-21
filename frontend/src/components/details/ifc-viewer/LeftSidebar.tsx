import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderTree,
  Search,
  X,
} from 'lucide-react';
import { IfcSpatialNode } from '../../../types/ifc';

interface LeftSidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  hasModel: boolean;
  tree: IfcSpatialNode[];
  selectedLocalId: number | null;
  hoveredLocalId: number | null;
  onSelectNode: (node: IfcSpatialNode) => void;
  onFocusNode: (node: IfcSpatialNode) => void;
}

function collectExpandableIds(nodes: IfcSpatialNode[], maxDepth = Infinity, depth = 0): Set<string> {
  const result = new Set<string>();
  for (const node of nodes) {
    if (node.children.length > 0 && depth < maxDepth) {
      result.add(node.nodeId);
      const childIds = collectExpandableIds(node.children, maxDepth, depth + 1);
      childIds.forEach((id) => result.add(id));
    }
  }
  return result;
}

function findAncestorNodeIds(
  nodes: IfcSpatialNode[],
  targetLocalId: number,
  ancestors: string[] = []
): string[] | null {
  for (const node of nodes) {
    if (node.localId === targetLocalId) {
      return ancestors;
    }
    if (node.children.length > 0) {
      const found = findAncestorNodeIds(node.children, targetLocalId, [...ancestors, node.nodeId]);
      if (found) return found;
    }
  }
  return null;
}

function filterSpatialTree(nodes: IfcSpatialNode[], query: string): IfcSpatialNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;

  const filtered: IfcSpatialNode[] = [];
  for (const node of nodes) {
    const matchedChildren = filterSpatialTree(node.children, q);
    const selfMatches =
      node.name.toLowerCase().includes(q) ||
      node.category.toLowerCase().includes(q) ||
      node.rawCategory.toLowerCase().includes(q) ||
      (node.localId !== null && String(node.localId).includes(q)) ||
      (node.guid && node.guid.toLowerCase().includes(q));

    if (selfMatches || matchedChildren.length > 0) {
      filtered.push({
        ...node,
        children: selfMatches && matchedChildren.length === 0 ? node.children : matchedChildren,
      });
    }
  }
  return filtered;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  isOpen,
  onCloseMobile,
  hasModel,
  tree,
  selectedLocalId,
  hoveredLocalId,
  onSelectNode,
  onFocusNode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  // Expand top levels automatically whenever a new IFC spatial tree arrives
  useEffect(() => {
    setSearchQuery('');
    if (tree.length > 0) {
      setExpandedIds(collectExpandableIds(tree, 3));
    } else {
      setExpandedIds(new Set());
    }
  }, [tree]);

  // Expand path to selected item when picked from 3D viewport
  useEffect(() => {
    if (selectedLocalId === null || tree.length === 0) return;
    const ancestors = findAncestorNodeIds(tree, selectedLocalId);
    if (ancestors && ancestors.length > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        let changed = false;
        for (const id of ancestors) {
          if (!next.has(id)) {
            next.add(id);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [selectedLocalId, tree]);

  const filteredTree = useMemo(() => filterSpatialTree(tree, searchQuery), [tree, searchQuery]);
  const isSearching = searchQuery.trim().length > 0;

  const toggleExpand = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedIds(collectExpandableIds(tree));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const renderNode = (node: IfcSpatialNode, depth = 0) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = isSearching || expandedIds.has(node.nodeId);
    const isSelected = node.localId !== null && selectedLocalId === node.localId;
    const isHovered = !isSelected && node.localId !== null && hoveredLocalId === node.localId;

    const titleText = [
      node.name,
      node.category,
      node.localId !== null ? `ExpressID: #${node.localId}` : null,
      node.guid ? `GlobalId: ${node.guid}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <div key={node.nodeId}>
        <div
          role="treeitem"
          aria-selected={isSelected}
          aria-expanded={hasChildren ? isExpanded : undefined}
          title={titleText}
          onClick={() => onSelectNode(node)}
          onDoubleClick={() => onFocusNode(node)}
          style={{ paddingLeft: `${8 + Math.min(depth, 7) * 12}px` }}
          className={`group flex items-start gap-1.5 pr-2 py-1.5 rounded-md cursor-pointer transition-colors select-none ${
            isSelected
              ? 'bg-[#8A1414]/10 text-[#7A0C0C] border border-[#8A1414]/40'
              : isHovered
                ? 'bg-[#F3E9D7] text-[#2D221A] border border-transparent'
                : 'text-[#44372C] hover:bg-[#F5ECE0] hover:text-[#2D221A] border border-transparent'
          }`}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => toggleExpand(node.nodeId, e)}
              aria-label={isExpanded ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`}
              className="w-5 h-5 mt-0.5 flex items-center justify-center rounded text-[#84725E] hover:text-[#7A0C0C] shrink-0 cursor-pointer"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          ) : (
            <span className="w-5 h-5 mt-0.5 flex items-center justify-center shrink-0">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSelected
                    ? 'bg-[#8A1414]'
                    : node.hasGeometry
                      ? 'bg-[#B58237] group-hover:bg-[#8A1414]'
                      : 'bg-[#D7C7AE]'
                }`}
              />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div
              className={`text-[12.5px] leading-snug truncate ${
                isSelected ? 'font-semibold text-[#7A0C0C]' : 'font-medium'
              }`}
            >
              {node.name}
            </div>
            <div className="flex items-center gap-1.5 text-[10.5px] text-[#7C6A58] leading-tight mt-0.5">
              <span className="truncate text-[#9A6E32] font-medium">{node.category}</span>
              {node.localId !== null && (
                <span className="font-mono-tabular text-[#84725E] shrink-0">
                  #{node.localId}
                </span>
              )}
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Cây phân cấp cấu kiện IFC"
      className="absolute lg:static inset-y-0 left-0 z-30 w-68 xl:w-72 bg-[#FCF8F1] border-r border-[#E2D3B8] flex flex-col min-h-0 shrink-0 shadow-xl lg:shadow-none"
    >
      {/* Đóng ngăn kéo trên màn hình nhỏ */}
      <div className="flex lg:hidden items-center justify-between px-3.5 py-2.5 border-b border-[#E2D3B8] bg-[#F6EEE0]">
        <span className="text-xs font-semibold text-[#7A0C0C]">Cấu trúc mô hình IFC</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh bên trái"
          className="p-1 text-[#736250] hover:text-[#7A0C0C] rounded cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tiêu đề & công cụ tìm kiếm cây IFC */}
      <div className="p-3 border-b border-[#E5D7BF] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FolderTree className="w-4 h-4 text-[#8A1414] shrink-0" />
            <h2 className="text-[13px] font-semibold text-[#2D221A] truncate">
              Cấu trúc không gian IFC
            </h2>
          </div>

          {hasModel && tree.length > 0 && (
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleExpandAll}
                title="Mở rộng tất cả"
                aria-label="Mở rộng tất cả"
                className="p-1.5 rounded text-[#7A6856] hover:text-[#7A0C0C] hover:bg-[#F3E9D7] transition-colors cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCollapseAll}
                title="Thu gọn tất cả"
                aria-label="Thu gọn tất cả"
                className="p-1.5 rounded text-[#7A6856] hover:text-[#7A0C0C] hover:bg-[#F3E9D7] transition-colors cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8A7865] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={!hasModel}
            placeholder="Tìm tên, loại IFC, ExpressID…"
            aria-label="Tìm kiếm cấu kiện trong cây IFC"
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#FFFDF9] border border-[#DCC8A6] rounded-md text-[#2D221A] placeholder:text-[#9A8874] focus:outline-none focus:border-[#8A1414] disabled:bg-[#F5EFE3] disabled:cursor-not-allowed"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7A6856] hover:text-[#7A0C0C] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Nội dung cây phân cấp */}
      {!hasModel ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-5 py-8">
          <div className="w-10 h-10 rounded-lg bg-[#FFFDF9] border border-[#E2D3B8] flex items-center justify-center mb-3 shadow-xs">
            <FolderTree className="w-5 h-5 text-[#B58237]" />
          </div>
          <p className="text-xs font-semibold text-[#2D221A] mb-1">Chưa có cây cấu kiện IFC</p>
          <p className="text-[11px] text-[#736250] leading-relaxed">
            Cây phân cấp không gian và danh sách cấu kiện sẽ hiển thị tự động ngay khi mô hình 3D
            được nạp thành công.
          </p>
        </div>
      ) : filteredTree.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-5 py-8">
          <p className="text-xs font-medium text-[#44372C] mb-1">Không tìm thấy cấu kiện phù hợp</p>
          <p className="text-[11px] text-[#736250]">
            Thử tìm theo tên bộ phận, mã loại (như IfcWall, IfcSlab), ExpressID hoặc GUID.
          </p>
        </div>
      ) : (
        <div
          role="tree"
          aria-label="Danh sách phân cấp thực thể IFC"
          className="flex-1 overflow-y-auto heritage-scroll p-2 space-y-0.5"
        >
          {filteredTree.map((node) => renderNode(node, 0))}
        </div>
      )}
    </aside>
  );
};
