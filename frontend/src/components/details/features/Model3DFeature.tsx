import React from 'react';
import { BuildingItem } from '../../../data/buildings';
import { IfcViewerPage } from '../../../pages/IfcViewerPage';

interface Model3DFeatureProps {
  building: BuildingItem;
  onOpenFullscreenViewer?: () => void;
}

export const Model3DFeature: React.FC<Model3DFeatureProps> = ({
  building,
  onOpenFullscreenViewer,
}) => {
  return (
    <section
      aria-label={`Tương tác mô hình 3D - ${building.name}`}
      className="w-full h-[calc(100vh-8.5rem)] lg:h-full min-h-[520px] flex flex-col"
    >
      {/* Khung trình xem mô hình IFC 3D tối đa diện tích, đồng bộ phong cách di sản */}
      <div className="flex-1 min-h-0 w-full rounded-xl overflow-hidden border border-[#DFCCA8] shadow-md bg-[#F4EFE6]">
        <IfcViewerPage
          embedded
          buildingId={building.id}
          buildingName={building.name}
          allowManualUpload={false}
          onOpenFullscreen={onOpenFullscreenViewer}
        />
      </div>
    </section>
  );
};
