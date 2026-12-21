export interface IfcSpatialNode {
  nodeId: string;
  localId: number | null;
  guid: string | null;
  name: string;
  category: string;
  rawCategory: string;
  hasGeometry: boolean;
  children: IfcSpatialNode[];
  descendantGeometryLocalIds: number[];
}

export interface IfcPropertyEntry {
  name: string;
  value: string;
  dataType?: string;
}

export interface IfcPropertySetGroup {
  id: string;
  name: string;
  source: 'instance' | 'type';
  properties: IfcPropertyEntry[];
}

export interface IfcQuantityEntry {
  setName: string;
  name: string;
  value: string;
  quantityType?: string;
  unit?: string;
}

export interface IfcQuantitySetGroup {
  id: string;
  name: string;
  source: 'instance' | 'type';
  quantities: IfcQuantityEntry[];
}

export interface IfcMaterialEntry {
  name: string;
  category?: string;
  thickness?: string;
  description?: string;
  source: 'instance' | 'type';
}

export interface IfcAttributeEntry {
  key: string;
  value: string;
  dataType?: string;
  section: string;
}

export interface IfcComponentDetails {
  localId: number;
  expressId: number;
  guid: string | null;
  name: string | null;
  entityType: string | null;
  rawEntityType: string | null;
  objectType: string | null;
  description: string | null;
  tag: string | null;
  predefinedType: string | null;
  spatialParent: string | null;
  materials: IfcMaterialEntry[];
  dimensionsAndQuantities: IfcQuantityEntry[];
  propertySets: IfcPropertySetGroup[];
  quantitySets: IfcQuantitySetGroup[];
  allAttributes: IfcAttributeEntry[];
}

export interface IfcModelSummary {
  fileName: string;
  fileSizeBytes: number;
  schema: string | null;
  totalItemsCount: number;
  geometryItemsCount: number;
  categoriesCount: number;
}

export interface IfcLoadingProgress {
  active: boolean;
  percent: number;
  stageLabel: string;
}

export interface IfcHoverPayload {
  localId: number;
  name: string;
  entityType: string | null;
  x: number;
  y: number;
}
