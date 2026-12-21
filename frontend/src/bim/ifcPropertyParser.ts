import * as FRAGS from '@thatopen/fragments';
import {
  IfcAttributeEntry,
  IfcComponentDetails,
  IfcMaterialEntry,
  IfcPropertyEntry,
  IfcPropertySetGroup,
  IfcQuantityEntry,
  IfcQuantitySetGroup,
  IfcSpatialNode,
} from '../types/ifc';

const KNOWN_IFC_NAMES: Record<string, string> = {
  IFCPROJECT: 'IfcProject',
  IFCSITE: 'IfcSite',
  IFCBUILDING: 'IfcBuilding',
  IFCBUILDINGSTOREY: 'IfcBuildingStorey',
  IFCSPACE: 'IfcSpace',
  IFCWALL: 'IfcWall',
  IFCWALLSTANDARDCASE: 'IfcWallStandardCase',
  IFCWALLELEMENTEDCASE: 'IfcWallElementedCase',
  IFCWALLTYPE: 'IfcWallType',
  IFCSLAB: 'IfcSlab',
  IFCSLABSTANDARDCASE: 'IfcSlabStandardCase',
  IFCSLABELEMENTEDCASE: 'IfcSlabElementedCase',
  IFCSLABTYPE: 'IfcSlabType',
  IFCROOF: 'IfcRoof',
  IFCROOFTYPE: 'IfcRoofType',
  IFCBEAM: 'IfcBeam',
  IFCBEAMSTANDARDCASE: 'IfcBeamStandardCase',
  IFCBEAMTYPE: 'IfcBeamType',
  IFCCOLUMN: 'IfcColumn',
  IFCCOLUMNSTANDARDCASE: 'IfcColumnStandardCase',
  IFCCOLUMNTYPE: 'IfcColumnType',
  IFCDOOR: 'IfcDoor',
  IFCDOORSTANDARDCASE: 'IfcDoorStandardCase',
  IFCDOORTYPE: 'IfcDoorType',
  IFCWINDOW: 'IfcWindow',
  IFCWINDOWSTANDARDCASE: 'IfcWindowStandardCase',
  IFCWINDOWTYPE: 'IfcWindowType',
  IFCSTAIR: 'IfcStair',
  IFCSTAIRFLIGHT: 'IfcStairFlight',
  IFCSTAIRTYPE: 'IfcStairType',
  IFCRAMP: 'IfcRamp',
  IFCRAMPFLIGHT: 'IfcRampFlight',
  IFCRAILING: 'IfcRailing',
  IFCCURTAINWALL: 'IfcCurtainWall',
  IFCCOVERING: 'IfcCovering',
  IFCMEMBER: 'IfcMember',
  IFCMEMBERSTANDARDCASE: 'IfcMemberStandardCase',
  IFCPLATE: 'IfcPlate',
  IFCPLATESTANDARDCASE: 'IfcPlateStandardCase',
  IFCFOOTING: 'IfcFooting',
  IFCPILE: 'IfcPile',
  IFCCHIMNEY: 'IfcChimney',
  IFCSHADINGDEVICE: 'IfcShadingDevice',
  IFCELEMENTASSEMBLY: 'IfcElementAssembly',
  IFCBUILDINGELEMENTPART: 'IfcBuildingElementPart',
  IFCBUILDINGELEMENTPROXY: 'IfcBuildingElementProxy',
  IFCFURNISHINGELEMENT: 'IfcFurnishingElement',
  IFCFURNITURE: 'IfcFurniture',
  IFCANNOTATION: 'IfcAnnotation',
  IFCGRID: 'IfcGrid',
  IFCPROPERTYSET: 'IfcPropertySet',
  IFCELEMENTQUANTITY: 'IfcElementQuantity',
  IFCFLOWTERMINAL: 'IfcFlowTerminal',
  IFCFLOWSEGMENT: 'IfcFlowSegment',
  IFCFLOWFITTING: 'IfcFlowFitting',
  IFCFLOWCONTROLLER: 'IfcFlowController',
  IFCPIPESEGMENT: 'IfcPipeSegment',
  IFCPIPEFITTING: 'IfcPipeFitting',
  IFCDUCTSEGMENT: 'IfcDuctSegment',
  IFCDUCTFITTING: 'IfcDuctFitting',
  IFCSANITARYTERMINAL: 'IfcSanitaryTerminal',
  IFCLIGHTFIXTURE: 'IfcLightFixture',
  IFCSENSOR: 'IfcSensor',
  IFCALARM: 'IfcAlarm',
  IFCDISTRIBUTIONELEMENT: 'IfcDistributionElement',
  IFCRAMPFLIGHTTYPE: 'IfcRampFlightType',
  IFCSTAIRFLIGHTTYPE: 'IfcStairFlightType',
  IFCBRIDGE: 'IfcBridge',
  IFCBRIDGEPART: 'IfcBridgePart',
  IFCROAD: 'IfcRoad',
  IFCROADPART: 'IfcRoadPart',
  IFCRAILWAY: 'IfcRailway',
  IFCFACILITY: 'IfcFacility',
  IFCALIGNMENT: 'IfcAlignment',
};

const IFC_WORD_TOKENS = [
  'STANDARDCASE',
  'ELEMENTEDCASE',
  'BUILDING',
  'STOREY',
  'ELEMENT',
  'PROXY',
  'CURTAIN',
  'SHADING',
  'DEVICE',
  'COVERING',
  'FOOTING',
  'RAILING',
  'ASSEMBLY',
  'FURNISHING',
  'FURNITURE',
  'ANNOTATION',
  'DISTRIBUTION',
  'TERMINAL',
  'SEGMENT',
  'FITTING',
  'CONTROLLER',
  'SANITARY',
  'LIGHT',
  'FIXTURE',
  'OPENING',
  'MEMBER',
  'PLATE',
  'FLIGHT',
  'STAIR',
  'WALL',
  'SLAB',
  'ROOF',
  'BEAM',
  'COLUMN',
  'DOOR',
  'WINDOW',
  'SITE',
  'PROJECT',
  'SPACE',
  'PART',
  'TYPE',
  'PIPE',
  'DUCT',
  'CHIMNEY',
  'RAMP',
  'PILE',
  'GRID',
  'BRIDGE',
  'ROAD',
  'RAIL',
  'FACILITY',
  'ALIGNMENT',
  'FLOW',
];

export function formatIfcEntityName(raw: string | null | undefined): string {
  if (!raw) return 'IfcObject';
  const upper = raw.trim().toUpperCase();
  if (KNOWN_IFC_NAMES[upper]) {
    return KNOWN_IFC_NAMES[upper];
  }
  if (upper.startsWith('IFC')) {
    let rest = upper.slice(3);
    const parts: string[] = [];
    while (rest.length > 0) {
      let matched = '';
      for (const token of IFC_WORD_TOKENS) {
        if (rest.startsWith(token) && token.length > matched.length) {
          matched = token;
        }
      }
      if (matched) {
        parts.push(matched.charAt(0) + matched.slice(1).toLowerCase());
        rest = rest.slice(matched.length);
      } else {
        parts.push(rest.charAt(0) + rest.slice(1).toLowerCase());
        break;
      }
    }
    return `Ifc${parts.join('')}`;
  }
  return raw;
}

type RawItemRecord = Record<string, unknown>;

function isAttributeHolder(val: unknown): val is { value: unknown; type?: string } {
  return typeof val === 'object' && val !== null && 'value' in val && !Array.isArray(val);
}

function isItemDataObject(val: unknown): val is RawItemRecord {
  return (
    typeof val === 'object' &&
    val !== null &&
    !Array.isArray(val) &&
    ('_category' in val || '_localId' in val || '_guid' in val)
  );
}

function unwrapScalar(val: unknown): string | number | boolean | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (isAttributeHolder(val)) {
    return unwrapScalar(val.value);
  }
  if (Array.isArray(val)) {
    const items = val
      .map((item) => unwrapScalar(item))
      .filter((item): item is string | number | boolean => item !== null && item !== '');
    return items.length > 0 ? items.join(', ') : null;
  }
  return null;
}

function getAttrString(record: RawItemRecord, key: string): string | null {
  const raw = record[key];
  const val = unwrapScalar(raw);
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

function getAttrType(record: RawItemRecord, key: string): string | undefined {
  const raw = record[key];
  if (isAttributeHolder(raw) && typeof raw.type === 'string') {
    return raw.type;
  }
  return undefined;
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n)) return n.toLocaleString('vi-VN');
  const rounded = Math.round(n * 10000) / 10000;
  return rounded.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
}

function formatAnyValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'Đúng (True)' : 'Sai (False)';
  if (typeof val === 'number') return formatNumber(val);
  if (typeof val === 'string') return val.trim();
  if (isAttributeHolder(val)) return formatAnyValue(val.value);
  if (Array.isArray(val)) {
    const parts = val.map((v) => formatAnyValue(v)).filter((v) => v.length > 0);
    return parts.join(', ');
  }
  return String(val);
}

function getRelationItems(record: RawItemRecord, key: string): RawItemRecord[] {
  const raw = record[key];
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is RawItemRecord => isItemDataObject(item));
}

function inferUnitFromType(dataType?: string): string | undefined {
  if (!dataType) return undefined;
  const upper = dataType.toUpperCase();
  if (upper.includes('LENGTH') || upper.includes('POSITIVE_LENGTH')) return 'm';
  if (upper.includes('AREA')) return 'm²';
  if (upper.includes('VOLUME')) return 'm³';
  if (upper.includes('MASS') || upper.includes('WEIGHT')) return 'kg';
  if (upper.includes('ANGLE')) return 'rad';
  if (upper.includes('TIME')) return 's';
  if (upper.includes('THERMALTRANSMITTANCE')) return 'W/(m²·K)';
  return undefined;
}

export async function buildSpatialTree(model: FRAGS.FragmentsModel): Promise<{
  roots: IfcSpatialNode[];
  nodeByLocalId: Map<number, IfcSpatialNode>;
  allGeometryIds: number[];
}> {
  const [rawStructure, geomIds] = await Promise.all([
    model.getSpatialStructure(),
    model.getItemsIdsWithGeometry(),
  ]);

  const geometryIdSet = new Set<number>(geomIds);
  const allLocalIdsSet = new Set<number>();

  const collectIds = (item: FRAGS.SpatialTreeItem) => {
    if (typeof item.localId === 'number') {
      allLocalIdsSet.add(item.localId);
    }
    if (item.children) {
      for (const child of item.children) {
        collectIds(child);
      }
    }
  };
  collectIds(rawStructure);

  const allLocalIds = Array.from(allLocalIdsSet);
  const itemMetaMap = new Map<
    number,
    { name: string | null; guid: string | null; rawCategory: string }
  >();

  const CHUNK_SIZE = 300;
  for (let i = 0; i < allLocalIds.length; i += CHUNK_SIZE) {
    const chunk = allLocalIds.slice(i, i + CHUNK_SIZE);
    const itemsData = await model.getItemsData(chunk, {
      attributesDefault: true,
      relationsDefault: { attributes: false, relations: false },
    });

    for (const data of itemsData) {
      const rec = data as unknown as RawItemRecord;
      const idVal = unwrapScalar(rec._localId);
      if (typeof idVal !== 'number') continue;
      const name =
        getAttrString(rec, 'Name') ??
        getAttrString(rec, 'LongName') ??
        getAttrString(rec, 'ObjectType') ??
        null;
      const guid = getAttrString(rec, '_guid');
      const rawCategory = getAttrString(rec, '_category') ?? '';
      itemMetaMap.set(idVal, { name, guid, rawCategory });
    }
  }

  const nodeByLocalId = new Map<number, IfcSpatialNode>();
  let syntheticCounter = 0;

  const SPATIAL_CONTAINER_CATEGORIES = new Set([
    'IFCPROJECT',
    'IFCSITE',
    'IFCBUILDING',
    'IFCBUILDINGSTOREY',
    'IFCSPACE',
    'IFCBRIDGE',
    'IFCROAD',
    'IFCRAILWAY',
    'IFCFACILITY',
  ]);

  const transformNodes = (item: FRAGS.SpatialTreeItem, path: string): IfcSpatialNode[] => {
    const children: IfcSpatialNode[] = [];
    if (item.children) {
      item.children.forEach((child, idx) => {
        children.push(...transformNodes(child, `${path}-${idx}`));
      });
    }

    const localId = typeof item.localId === 'number' ? item.localId : null;
    const rawGroupCategory = (item.category || '').toUpperCase();

    // Unwrap synthetic category-grouping nodes for spatial containers or single items
    if (localId === null) {
      if (children.length === 0) return [];
      if (
        !rawGroupCategory ||
        SPATIAL_CONTAINER_CATEGORIES.has(rawGroupCategory) ||
        children.length === 1
      ) {
        return children;
      }
      const formattedGroupCat = formatIfcEntityName(rawGroupCategory);
      const descSet = new Set<number>();
      for (const child of children) {
        for (const gid of child.descendantGeometryLocalIds) {
          descSet.add(gid);
        }
      }
      return [
        {
          nodeId: `ifc-group-${rawGroupCategory}-${++syntheticCounter}`,
          localId: null,
          guid: null,
          name: `${formattedGroupCat} (${children.length})`,
          category: formattedGroupCat,
          rawCategory: rawGroupCategory,
          hasGeometry: false,
          children,
          descendantGeometryLocalIds: Array.from(descSet),
        },
      ];
    }

    const meta = itemMetaMap.get(localId);
    const rawCategory = (meta?.rawCategory || rawGroupCategory).toUpperCase();
    const formattedCategory = rawCategory ? formatIfcEntityName(rawCategory) : 'IfcObject';

    const hasGeometry = geometryIdSet.has(localId);
    const descSet = new Set<number>();
    if (hasGeometry) {
      descSet.add(localId);
    }
    for (const child of children) {
      for (const gid of child.descendantGeometryLocalIds) {
        descSet.add(gid);
      }
    }

    const displayName = meta?.name || `${formattedCategory} #${localId}`;

    const node: IfcSpatialNode = {
      nodeId: `ifc-${localId}-${path}`,
      localId,
      guid: meta?.guid ?? null,
      name: displayName,
      category: formattedCategory,
      rawCategory,
      hasGeometry,
      children,
      descendantGeometryLocalIds: Array.from(descSet),
    };

    if (!nodeByLocalId.has(localId)) {
      nodeByLocalId.set(localId, node);
    }
    return [node];
  };

  const roots = transformNodes(rawStructure, '0');

  return {
    roots,
    nodeByLocalId,
    allGeometryIds: geomIds,
  };
}

const DIMENSION_KEY_REGEX =
  /^(width|height|length|depth|thickness|area|volume|perimeter|elevation|span|slope|diameter|radius|netarea|grossarea|netvolume|grossvolume|netsidearea|grosssidearea|footprintarea|outersurfacearea|crosssectionarea|clearheight|headroom|sillheight|nominalwidth|nominalheight)/i;

function extractPropertyEntries(psetRecord: RawItemRecord): IfcPropertyEntry[] {
  const entries: IfcPropertyEntry[] = [];
  const propItems = getRelationItems(psetRecord, 'HasProperties');

  for (const prop of propItems) {
    const cat = (getAttrString(prop, '_category') ?? '').toUpperCase();
    const propName = getAttrString(prop, 'Name');
    if (!propName) continue;

    let valueStr = '';
    let dataType: string | undefined;

    if (cat === 'IFCPROPERTYSINGLEVALUE' || 'NominalValue' in prop) {
      valueStr = formatAnyValue(prop.NominalValue);
      dataType = getAttrType(prop, 'NominalValue');
    } else if (cat === 'IFCPROPERTYENUMERATEDVALUE' || 'EnumerationValues' in prop) {
      valueStr = formatAnyValue(prop.EnumerationValues);
      dataType = getAttrType(prop, 'EnumerationValues');
    } else if (cat === 'IFCPROPERTYLISTVALUE' || 'ListValues' in prop) {
      valueStr = formatAnyValue(prop.ListValues);
      dataType = getAttrType(prop, 'ListValues');
    } else if (cat === 'IFCPROPERTYBOUNDEDVALUE' || 'UpperBoundValue' in prop || 'LowerBoundValue' in prop) {
      const low = formatAnyValue(prop.LowerBoundValue);
      const high = formatAnyValue(prop.UpperBoundValue);
      valueStr = [low, high].filter(Boolean).join(' – ');
      dataType = getAttrType(prop, 'UpperBoundValue') ?? getAttrType(prop, 'LowerBoundValue');
    } else if (cat === 'IFCPROPERTYTABLEVALUE' || 'DefiningValues' in prop) {
      const def = formatAnyValue(prop.DefiningValues);
      const val = formatAnyValue(prop.DefinedValues);
      valueStr = def && val ? `${def} → ${val}` : def || val;
    } else {
      for (const [k, v] of Object.entries(prop)) {
        if (k.startsWith('_') || k === 'Name' || k === 'Description' || Array.isArray(v)) continue;
        const formatted = formatAnyValue(v);
        if (formatted) {
          valueStr = formatted;
          dataType = getAttrType(prop, k);
          break;
        }
      }
    }

    entries.push({
      name: propName,
      value: valueStr || 'Chưa có dữ liệu',
      dataType,
    });
  }

  return entries;
}

function extractQuantityEntries(qsetRecord: RawItemRecord, setName: string): IfcQuantityEntry[] {
  const entries: IfcQuantityEntry[] = [];
  const qItems = getRelationItems(qsetRecord, 'Quantities');

  for (const q of qItems) {
    const qName = getAttrString(q, 'Name');
    if (!qName) continue;

    const cat = (getAttrString(q, '_category') ?? '').toUpperCase();
    const valueKeys = [
      { key: 'LengthValue', unit: 'm', label: 'Chiều dài' },
      { key: 'AreaValue', unit: 'm²', label: 'Diện tích' },
      { key: 'VolumeValue', unit: 'm³', label: 'Thể tích' },
      { key: 'WeightValue', unit: 'kg', label: 'Khối lượng' },
      { key: 'CountValue', unit: '', label: 'Số lượng' },
      { key: 'NumberValue', unit: '', label: 'Giá trị' },
      { key: 'TimeValue', unit: 's', label: 'Thời gian' },
    ];

    let valueStr = '';
    let unitStr: string | undefined;
    let qTypeLabel: string | undefined;

    for (const candidate of valueKeys) {
      if (candidate.key in q) {
        const formatted = formatAnyValue(q[candidate.key]);
        if (formatted) {
          valueStr = formatted;
          unitStr = getAttrString(q, 'Unit') ?? (candidate.unit || undefined);
          qTypeLabel = candidate.label;
          break;
        }
      }
    }

    if (!valueStr) {
      for (const [k, v] of Object.entries(q)) {
        if (k.startsWith('_') || k === 'Name' || k === 'Description' || Array.isArray(v)) continue;
        const formatted = formatAnyValue(v);
        if (formatted) {
          valueStr = formatted;
          break;
        }
      }
    }

    entries.push({
      setName,
      name: qName,
      value: valueStr ? (unitStr ? `${valueStr} ${unitStr}` : valueStr) : 'Chưa có dữ liệu',
      quantityType: qTypeLabel ?? (cat ? formatIfcEntityName(cat) : undefined),
      unit: unitStr,
    });
  }

  return entries;
}

function extractMaterialsFromNode(
  node: RawItemRecord,
  source: 'instance' | 'type',
  out: IfcMaterialEntry[],
  visited: Set<number>
): void {
  const id = unwrapScalar(node._localId);
  if (typeof id === 'number') {
    if (visited.has(id)) return;
    visited.add(id);
  }

  const cat = (getAttrString(node, '_category') ?? '').toUpperCase();

  if (cat === 'IFCMATERIAL') {
    const name = getAttrString(node, 'Name') ?? 'Vật liệu chưa đặt tên';
    out.push({
      name,
      category: getAttrString(node, 'Category') ?? undefined,
      description: getAttrString(node, 'Description') ?? undefined,
      source,
    });
    return;
  }

  if (cat === 'IFCMATERIALLAYER') {
    const thicknessRaw = formatAnyValue(node.LayerThickness);
    const matItems = getRelationItems(node, 'Material');
    if (matItems.length > 0) {
      for (const mat of matItems) {
        const matName = getAttrString(mat, 'Name') ?? getAttrString(node, 'Name') ?? 'Vật liệu lớp';
        out.push({
          name: matName,
          category: getAttrString(mat, 'Category') ?? getAttrString(node, 'Category') ?? undefined,
          thickness: thicknessRaw || undefined,
          description: getAttrString(node, 'Description') ?? getAttrString(mat, 'Description') ?? undefined,
          source,
        });
      }
    } else {
      const name = getAttrString(node, 'Name');
      if (name) {
        out.push({
          name,
          category: getAttrString(node, 'Category') ?? undefined,
          thickness: thicknessRaw || undefined,
          source,
        });
      }
    }
    return;
  }

  if (cat === 'IFCMATERIALCONSTITUENT' || cat === 'IFCMATERIALPROFILE') {
    const partName = getAttrString(node, 'Name');
    const matItems = getRelationItems(node, 'Material');
    if (matItems.length > 0) {
      for (const mat of matItems) {
        const matName = getAttrString(mat, 'Name');
        out.push({
          name: matName ? (partName && partName !== matName ? `${matName} (${partName})` : matName) : partName || 'Vật liệu cấu thành',
          category: getAttrString(mat, 'Category') ?? getAttrString(node, 'Category') ?? undefined,
          description: getAttrString(node, 'Description') ?? undefined,
          source,
        });
      }
    } else if (partName) {
      out.push({
        name: partName,
        category: getAttrString(node, 'Category') ?? undefined,
        source,
      });
    }
    return;
  }

  const childKeys = [
    'ForLayerSet',
    'ForProfileSet',
    'MaterialLayers',
    'MaterialConstituents',
    'MaterialProfiles',
    'Materials',
    'Material',
    'HasAssociations',
  ];
  for (const key of childKeys) {
    const items = getRelationItems(node, key);
    for (const child of items) {
      extractMaterialsFromNode(child, source, out, visited);
    }
  }
}

export async function extractComponentDetails(
  model: FRAGS.FragmentsModel,
  localId: number
): Promise<IfcComponentDetails | null> {
  const results = await model.getItemsData([localId], {
    attributesDefault: true,
    relationsDefault: { attributes: true, relations: true },
  });

  if (!results || results.length === 0) return null;
  const root = results[0] as unknown as RawItemRecord;
  if (!root || Object.keys(root).length === 0) return null;

  const rawCategory = getAttrString(root, '_category');
  const entityType = rawCategory ? formatIfcEntityName(rawCategory) : null;
  const guid = getAttrString(root, '_guid');
  const expressIdNum = unwrapScalar(root._localId);
  const expressId = typeof expressIdNum === 'number' ? expressIdNum : localId;

  const name = getAttrString(root, 'Name') ?? getAttrString(root, 'LongName');
  const objectType = getAttrString(root, 'ObjectType') ?? getAttrString(root, 'ElementType');
  const description = getAttrString(root, 'Description');
  const tag = getAttrString(root, 'Tag');
  const predefinedType = getAttrString(root, 'PredefinedType');

  // Spatial parent
  let spatialParent: string | null = null;
  const contained = getRelationItems(root, 'ContainedInStructure');
  const decomposes = getRelationItems(root, 'Decomposes');
  const parentCandidates = [...contained, ...decomposes];
  if (parentCandidates.length > 0) {
    const parent = parentCandidates[0];
    const pName = getAttrString(parent, 'Name') ?? getAttrString(parent, 'LongName');
    const pCat = getAttrString(parent, '_category');
    const pType = pCat ? formatIfcEntityName(pCat) : null;
    if (pName && pType) spatialParent = `${pName} (${pType})`;
    else spatialParent = pName || pType;
  }

  // Extract Property Sets, Quantity Sets, and Type relations
  const propertySets: IfcPropertySetGroup[] = [];
  const quantitySets: IfcQuantitySetGroup[] = [];
  const materials: IfcMaterialEntry[] = [];
  const materialVisited = new Set<number>();

  const seenPsetKeys = new Set<string>();
  const seenQsetKeys = new Set<string>();
  const visitedDefIds = new Set<number>();

  const processDefinitionEntity = (item: RawItemRecord, source: 'instance' | 'type') => {
    const cat = (getAttrString(item, '_category') ?? '').toUpperCase();
    const itemId = unwrapScalar(item._localId);
    if (typeof itemId === 'number') {
      if (visitedDefIds.has(itemId)) return;
      visitedDefIds.add(itemId);
    }
    const idStr = typeof itemId === 'number' ? String(itemId) : Math.random().toString(36).slice(2);

    if (cat === 'IFCPROPERTYSET' || 'HasProperties' in item) {
      const psetName = getAttrString(item, 'Name') ?? `PropertySet #${idStr}`;
      const dedupeKey = `${source}:${psetName}:${idStr}`;
      if (!seenPsetKeys.has(dedupeKey)) {
        seenPsetKeys.add(dedupeKey);
        const properties = extractPropertyEntries(item);
        if (properties.length > 0) {
          propertySets.push({
            id: `pset-${idStr}-${source}`,
            name: psetName,
            source,
            properties,
          });
        }
      }
      return;
    }

    if (cat === 'IFCELEMENTQUANTITY' || 'Quantities' in item) {
      const qsetName = getAttrString(item, 'Name') ?? `QuantitySet #${idStr}`;
      const dedupeKey = `${source}:${qsetName}:${idStr}`;
      if (!seenQsetKeys.has(dedupeKey)) {
        seenQsetKeys.add(dedupeKey);
        const quantities = extractQuantityEntries(item, qsetName);
        if (quantities.length > 0) {
          quantitySets.push({
            id: `qset-${idStr}-${source}`,
            name: qsetName,
            source,
            quantities,
          });
        }
      }
      return;
    }

    // Type definition (e.g., IfcWallType, IfcDoorStyle, etc.)
    const typePsets = getRelationItems(item, 'HasPropertySets');
    for (const tp of typePsets) {
      processDefinitionEntity(tp, 'type');
    }
    const typeIsDefined = getRelationItems(item, 'IsDefinedBy');
    for (const td of typeIsDefined) {
      processDefinitionEntity(td, 'type');
    }
    const typeAssocs = getRelationItems(item, 'HasAssociations');
    for (const ta of typeAssocs) {
      extractMaterialsFromNode(ta, 'type', materials, materialVisited);
    }
  };

  for (const relItem of getRelationItems(root, 'IsDefinedBy')) {
    processDefinitionEntity(relItem, 'instance');
  }
  for (const directPset of getRelationItems(root, 'HasPropertySets')) {
    processDefinitionEntity(directPset, 'instance');
  }

  for (const assoc of getRelationItems(root, 'HasAssociations')) {
    extractMaterialsFromNode(assoc, 'instance', materials, materialVisited);
  }

  // Deduplicate materials preserving first appearance (instance before type)
  const dedupedMaterials: IfcMaterialEntry[] = [];
  const seenMatKeys = new Set<string>();
  for (const mat of materials) {
    const key = `${mat.name}|${mat.thickness ?? ''}|${mat.category ?? ''}`;
    if (!seenMatKeys.has(key)) {
      seenMatKeys.add(key);
      dedupedMaterials.push(mat);
    }
  }

  // Dimensions & Quantities summary
  const dimensionsAndQuantities: IfcQuantityEntry[] = [];
  const seenDimKeys = new Set<string>();

  for (const qset of quantitySets) {
    for (const q of qset.quantities) {
      const key = `${q.setName}:${q.name}`;
      if (!seenDimKeys.has(key)) {
        seenDimKeys.add(key);
        dimensionsAndQuantities.push(q);
      }
    }
  }

  for (const pset of propertySets) {
    const isDimensionSet = /dimension|kích thước|geometry|size/i.test(pset.name);
    for (const p of pset.properties) {
      if (isDimensionSet || DIMENSION_KEY_REGEX.test(p.name.replace(/[\s_-]/g, ''))) {
        const key = `${pset.name}:${p.name}`;
        if (!seenDimKeys.has(key)) {
          seenDimKeys.add(key);
          const unit = inferUnitFromType(p.dataType);
          dimensionsAndQuantities.push({
            setName: pset.name,
            name: p.name,
            value: unit && !p.value.includes(unit) && p.value !== 'Chưa có dữ liệu'
              ? `${p.value} ${unit}`
              : p.value,
            quantityType: p.dataType,
            unit,
          });
        }
      }
    }
  }

  // Direct IFC scalar dimensions on instance (e.g., OverallHeight, OverallWidth, Elevation, RefElevation)
  const directDimensionKeys = ['OverallHeight', 'OverallWidth', 'Elevation', 'RefElevation'];
  for (const key of directDimensionKeys) {
    if (key in root) {
      const val = formatAnyValue(root[key]);
      if (val) {
        const dimKey = `Thuộc tính trực tiếp:${key}`;
        if (!seenDimKeys.has(dimKey)) {
          seenDimKeys.add(dimKey);
          dimensionsAndQuantities.push({
            setName: 'Thuộc tính trực tiếp',
            name: key,
            value: val.includes('m') ? val : `${val} m`,
            quantityType: getAttrType(root, key),
            unit: 'm',
          });
        }
      }
    }
  }

  // Collect all raw attributes & relation summaries for "Xem tất cả thuộc tính"
  const allAttributes: IfcAttributeEntry[] = [];
  for (const [key, val] of Object.entries(root)) {
    if (Array.isArray(val)) {
      const relItems = val.filter((item): item is RawItemRecord => isItemDataObject(item));
      if (relItems.length > 0) {
        const summary = relItems
          .map((item) => {
            const n = getAttrString(item, 'Name') ?? getAttrString(item, 'LongName');
            const c = getAttrString(item, '_category');
            const lid = unwrapScalar(item._localId);
            const label = n || (c ? formatIfcEntityName(c) : 'Thực thể');
            return lid !== null ? `${label} (#${lid})` : label;
          })
          .slice(0, 12)
          .join('; ');
        const suffix = relItems.length > 12 ? ` (+${relItems.length - 12} mục)` : '';
        allAttributes.push({
          key,
          value: `${summary}${suffix}`,
          dataType: `Quan hệ (${relItems.length})`,
          section: 'Quan hệ IFC',
        });
      }
      continue;
    }

    const formatted = formatAnyValue(val);
    if (formatted) {
      const cleanKey =
        key === '_localId'
          ? 'ExpressID (_localId)'
          : key === '_guid'
            ? 'GlobalId (_guid)'
            : key === '_category'
              ? 'Loại thực thể (_category)'
              : key;
      allAttributes.push({
        key: cleanKey,
        value: formatted,
        dataType: getAttrType(root, key),
        section: 'Thuộc tính thực thể',
      });
    }
  }

  // Also include raw attributes of linked IFC Type entity if any
  for (const relItem of getRelationItems(root, 'IsDefinedBy')) {
    const cat = (getAttrString(relItem, '_category') ?? '').toUpperCase();
    if (cat.endsWith('TYPE') || cat.endsWith('STYLE')) {
      for (const [k, v] of Object.entries(relItem)) {
        if (Array.isArray(v)) continue;
        const formatted = formatAnyValue(v);
        if (formatted) {
          allAttributes.push({
            key: `Type.${k}`,
            value: formatted,
            dataType: getAttrType(relItem, k),
            section: `Kiểu đối tượng (${formatIfcEntityName(cat)})`,
          });
        }
      }
    }
  }

  return {
    localId,
    expressId,
    guid,
    name,
    entityType,
    rawEntityType: rawCategory,
    objectType,
    description,
    tag,
    predefinedType,
    spatialParent,
    materials: dedupedMaterials,
    dimensionsAndQuantities,
    propertySets,
    quantitySets,
    allAttributes,
  };
}
