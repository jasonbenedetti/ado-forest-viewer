export type WorkItemType = 'Epic' | 'Feature' | 'Story';

export const WORK_ITEM_TYPE_LABELS: Record<WorkItemType, string> = {
  Epic: 'Epic',
  Feature: 'Feature',
  Story: 'Story',
};

export type WorkItemState = string;

export type DatasetId = 'sample' | 'scale' | 'live';

export type HealthFlag = 'missing-ac' | 'orphan' | 'blocked' | 'skipped-tier' | 'no-children';

export type ForestViewMode = 'graph' | 'list';

export type CollapseDepth = 'epic' | 'feature' | 'all' | 'custom';

export type AdoRelationType =
  | 'System.LinkTypes.Hierarchy-Forward'
  | 'System.LinkTypes.Hierarchy-Reverse'
  | 'System.LinkTypes.Dependency-Forward'
  | 'System.LinkTypes.Dependency-Reverse'
  | 'System.LinkTypes.Related';

export interface AdoRelation {
  rel: AdoRelationType;
  targetId: number;
  comment?: string;
}

export interface AdoWorkItem {
  id: number;
  type: WorkItemType;
  adoWorkItemType?: string;
  title: string;
  state: WorkItemState;
  owner: string;
  areaPath: string;
  teamProject: string;
  iterationPath: string;
  tags: string[];
  description: string;
  acceptanceCriteria?: string;
  relations: AdoRelation[];
}

export interface ProgressRollup {
  completed: number;
  total: number;
  percent: number;
}

export interface ForestFilterState {
  search: string;
  hideClosed: boolean;
  areaPaths: string[];
  workItemTypes: WorkItemType[];
  healthFilters: HealthFlag[];
  dependenciesOnly: boolean;
  stakeholderMode: boolean;
}

export const DEFAULT_FILTER_STATE: ForestFilterState = {
  search: '',
  hideClosed: false,
  areaPaths: [],
  workItemTypes: [],
  healthFilters: [],
  dependenciesOnly: false,
  stakeholderMode: false,
};

export interface TierSummaryRow {
  type: WorkItemType;
  total: number;
  done: number;
  active: number;
  orphanCount: number;
}

export interface ForestSummaryMetrics {
  totalItems: number;
  tiers: TierSummaryRow[];
  totalOrphans: number;
  missingAcCount: number;
  blockedCount: number;
  skippedTierCount: number;
  noChildrenCount: number;
  crossBoardDependencyCount: number;
}

export type GraphEdgeKind = 'hierarchy' | 'dependency';

export interface GraphEdge {
  id: string;
  sourceId: number;
  targetId: number;
  kind: GraphEdgeKind;
  label?: string;
  isCrossBoard: boolean;
  path: string;
  labelX: number;
  labelY: number;
  labelWidth?: number;
}

export interface LayoutNode {
  item: AdoWorkItem;
  swimlaneId: string;
  tierIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hasDependency: boolean;
  dependencyCount: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  hiddenDescendantCount: number;
  healthFlags: HealthFlag[];
  progress: ProgressRollup | null;
}

export interface SwimlaneLayout {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  hasEpicTier: boolean;
  areaPaths: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  itemCount: number;
  totalItemCount: number;
  isCollapsed: boolean;
  progress: ProgressRollup | null;
}

export interface TierColumnHeader {
  type: WorkItemType;
  x: number;
  width: number;
}

export interface ForestLayoutOptions {
  dependenciesOnly?: boolean;
  availableWidth?: number;
  maxDepth?: CollapseDepth;
  collapsedNodeIds?: ReadonlySet<number>;
  collapsedLaneIds?: ReadonlySet<string>;
}

export interface ForestLayoutResult {
  swimlanes: SwimlaneLayout[];
  nodes: LayoutNode[];
  edges: GraphEdge[];
  tiers: TierColumnHeader[];
  canvasWidth: number;
  canvasHeight: number;
  dependencyNodeIds: Set<number>;
  dependencyEdgeIds: Set<string>;
}

export interface ResolvedLink {
  direction: 'incoming' | 'outgoing';
  kind: GraphEdgeKind;
  relationLabel: string;
  targetItem: AdoWorkItem;
  isCrossBoard: boolean;
  comment?: string;
}

export interface LineageFocus {
  nodeIds: Set<number>;
  edgeIds: Set<string>;
}

export interface RawDependencyPair {
  sourceId: number;
  targetId: number;
  label: string;
  isCrossBoard: boolean;
  comment?: string;
}

export interface ForestGraphIndex {
  byId: Map<number, AdoWorkItem>;
  parentMap: Map<number, number[]>;
  childrenMap: Map<number, number[]>;
  sameBoardChildrenMap: Map<number, number[]>;
  sameBoardParentMap: Map<number, number[]>;
  dependencyPairs: RawDependencyPair[];
  dependencyNodeIds: Set<number>;
  dependencyCountById: Map<number, number>;
  healthFlagsById: Map<number, HealthFlag[]>;
  progressById: Map<number, ProgressRollup>;
}
