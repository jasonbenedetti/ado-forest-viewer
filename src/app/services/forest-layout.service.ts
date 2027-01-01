import { inject, Injectable } from '@angular/core';
import {
  AdoWorkItem,
  CollapseDepth,
  ForestGraphIndex,
  ForestLayoutOptions,
  ForestLayoutResult,
  GraphEdge,
  LayoutNode,
  SwimlaneLayout,
  TierColumnHeader,
  WorkItemType,
} from '@models/work-item.model';
import { ForestGraphService } from '@services/forest-graph.service';

const ALL_TIERS: WorkItemType[] = ['Epic', 'Feature', 'Story'];

const MIN_NODE_WIDTH = 252;
const MAX_NODE_WIDTH = 364;
const NODE_HEIGHT = 104;
const MIN_COL_GAP = 84;
const ROW_GAP = 20;
const LANE_PADDING_X = 28;
const LANE_HEADER_HEIGHT = 56;
const LANE_PADDING_TOP = 20;
const LANE_PADDING_BOTTOM = 24;
const LANE_GAP = 24;
const CANVAS_PADDING_X = 28;
const CANVAS_PADDING_TOP = 64;
const CANVAS_PADDING_BOTTOM = 44;
const BASE_RIGHT_PADDING = 48;

interface SwimlaneBucket {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  hasEpicTier: boolean;
  items: AdoWorkItem[];
  areaPaths: Set<string>;
}

@Injectable({ providedIn: 'root' })
export class ForestLayoutService {
  private readonly graphService = inject(ForestGraphService);

  computeLayout(
    items: AdoWorkItem[],
    options: ForestLayoutOptions,
    precomputedIndex?: ForestGraphIndex
  ): ForestLayoutResult {
    const index = precomputedIndex ?? this.graphService.buildIndex(items);
    const collapsedNodes = options.collapsedNodeIds ?? new Set<number>();
    const collapsedLanes = options.collapsedLaneIds ?? new Set<string>();

    // When dependenciesOnly is enabled, compact the forest to only dependency-connected items
    const workingItems = options.dependenciesOnly
      ? items.filter((item) => index.dependencyNodeIds.has(item.id))
      : items;

    const activeTiers: WorkItemType[] = [...ALL_TIERS];

    // Group swimlanes consistently by Board / AreaPath so every project/team board gets
    // one clear container (scales cleanly to 9+ projects).
    const buckets = new Map<string, SwimlaneBucket>();

    for (const item of workingItems) {
      const boardKey = item.areaPath || item.teamProject || 'Unassigned';
      const laneId = `board-${boardKey}`;

      let bucket = buckets.get(laneId);
      if (!bucket) {
        bucket = {
          id: laneId,
          title: boardKey,
          subtitle: item.teamProject,
          badgeText: 'No Epic Tier',
          hasEpicTier: false,
          items: [],
          areaPaths: new Set<string>(),
        };
        buckets.set(laneId, bucket);
      }

      bucket.items.push(item);
      if (item.areaPath) {
        bucket.areaPaths.add(item.areaPath);
      }
    }

    for (const bucket of buckets.values()) {
      const epics = bucket.items.filter((i) => i.type === 'Epic');

      if (epics.length > 0) {
        bucket.hasEpicTier = true;
        bucket.badgeText = epics.length === 1 ? '1 Epic' : `${epics.length} Epics`;
        bucket.subtitle = `${bucket.subtitle} • Epic-backed board`;
      } else {
        bucket.hasEpicTier = false;
        bucket.badgeText = 'No Epic Tier';
        bucket.subtitle = `${bucket.subtitle} • Starts at Feature/Story`;
      }
    }

    const orderedBuckets = Array.from(buckets.values()).sort((a, b) => {
      if (a.items.length !== b.items.length) {
        return b.items.length - a.items.length;
      }
      if (a.hasEpicTier !== b.hasEpicTier) {
        return a.hasEpicTier ? -1 : 1;
      }
      return a.title.localeCompare(b.title);
    });

    // Responsive column widths & gaps
    const tierCount = Math.max(1, activeTiers.length);
    const minLaneWidth =
      LANE_PADDING_X * 2 + tierCount * MIN_NODE_WIDTH + (tierCount - 1) * MIN_COL_GAP;

    let nodeWidth = MIN_NODE_WIDTH;
    let colGap = MIN_COL_GAP;

    const targetCanvasWidth = Math.max(0, (options.availableWidth ?? 0) - 20);
    const usableLaneWidth = targetCanvasWidth - CANVAS_PADDING_X * 2 - BASE_RIGHT_PADDING;

    if (usableLaneWidth > minLaneWidth) {
      const innerWidth = usableLaneWidth - LANE_PADDING_X * 2;
      const extraTotal = usableLaneWidth - minLaneWidth;
      const extraPerNode = Math.floor((extraTotal * 0.65) / tierCount);
      nodeWidth = Math.min(MAX_NODE_WIDTH, MIN_NODE_WIDTH + extraPerNode);
      if (tierCount > 1) {
        colGap = Math.max(
          MIN_COL_GAP,
          Math.floor((innerWidth - tierCount * nodeWidth) / (tierCount - 1))
        );
      }
    }

    const tierXMap = new Map<WorkItemType, number>();
    const tiers: TierColumnHeader[] = activeTiers.map((type, idx) => {
      const x = CANVAS_PADDING_X + LANE_PADDING_X + idx * (nodeWidth + colGap);
      tierXMap.set(type, x);
      return { type, x, width: nodeWidth };
    });

    const laneWidth =
      LANE_PADDING_X * 2 +
      activeTiers.length * nodeWidth +
      Math.max(0, activeTiers.length - 1) * colGap;

    // Layout each swimlane vertically (supporting lane collapse & subtree collapse)
    const swimlanes: SwimlaneLayout[] = [];
    const nodes: LayoutNode[] = [];
    const nodeById = new Map<number, LayoutNode>();

    let currentLaneY = CANVAS_PADDING_TOP;

    for (const bucket of orderedBuckets) {
      const activeTierSet = new Set<WorkItemType>(activeTiers);
      const tierFilteredItems = bucket.items.filter((item) => activeTierSet.has(item.type));
      if (tierFilteredItems.length === 0) {
        continue;
      }

      const laneProgress = this.graphService.computeGroupProgress(bucket.items);
      const isLaneCollapsed = collapsedLanes.has(bucket.id);

      if (isLaneCollapsed) {
        swimlanes.push({
          id: bucket.id,
          title: bucket.title,
          subtitle: bucket.subtitle,
          badgeText: bucket.badgeText,
          hasEpicTier: bucket.hasEpicTier,
          areaPaths: Array.from(bucket.areaPaths),
          x: CANVAS_PADDING_X,
          y: currentLaneY,
          width: laneWidth,
          height: LANE_HEADER_HEIGHT,
          itemCount: 0,
          totalItemCount: tierFilteredItems.length,
          isCollapsed: true,
          progress: laneProgress,
        });
        currentLaneY += LANE_HEADER_HEIGHT + LANE_GAP;
        continue;
      }

      const laneAllIdSet = new Set<number>(tierFilteredItems.map((i) => i.id));
      const { visibleItems, relativeYMap, hasChildrenSet, hiddenDescendantCountMap } =
        this.layoutLaneItems(
          tierFilteredItems,
          laneAllIdSet,
          index.sameBoardParentMap,
          index.sameBoardChildrenMap,
          collapsedNodes,
          options.maxDepth
        );

      if (visibleItems.length === 0) {
        swimlanes.push({
          id: bucket.id,
          title: bucket.title,
          subtitle: bucket.subtitle,
          badgeText: bucket.badgeText,
          hasEpicTier: bucket.hasEpicTier,
          areaPaths: Array.from(bucket.areaPaths),
          x: CANVAS_PADDING_X,
          y: currentLaneY,
          width: laneWidth,
          height: LANE_HEADER_HEIGHT,
          itemCount: 0,
          totalItemCount: tierFilteredItems.length,
          isCollapsed: true,
          progress: laneProgress,
        });
        currentLaneY += LANE_HEADER_HEIGHT + LANE_GAP;
        continue;
      }

      let maxBottom = NODE_HEIGHT;
      for (const y of relativeYMap.values()) {
        maxBottom = Math.max(maxBottom, y + NODE_HEIGHT);
      }

      const contentTop = currentLaneY + LANE_HEADER_HEIGHT + LANE_PADDING_TOP;
      const laneHeight = LANE_HEADER_HEIGHT + LANE_PADDING_TOP + maxBottom + LANE_PADDING_BOTTOM;

      swimlanes.push({
        id: bucket.id,
        title: bucket.title,
        subtitle: bucket.subtitle,
        badgeText: bucket.badgeText,
        hasEpicTier: bucket.hasEpicTier,
        areaPaths: Array.from(bucket.areaPaths),
        x: CANVAS_PADDING_X,
        y: currentLaneY,
        width: laneWidth,
        height: laneHeight,
        itemCount: visibleItems.length,
        totalItemCount: tierFilteredItems.length,
        isCollapsed: false,
        progress: laneProgress,
      });

      for (const item of visibleItems) {
        const tierIndex = activeTiers.indexOf(item.type);
        const x = tierXMap.get(item.type) ?? CANVAS_PADDING_X + LANE_PADDING_X;
        const y = contentTop + (relativeYMap.get(item.id) ?? 0);
        const hasChildren = hasChildrenSet.has(item.id);
        const isCollapsed = hasChildren && collapsedNodes.has(item.id);

        const layoutNode: LayoutNode = {
          item,
          swimlaneId: bucket.id,
          tierIndex,
          x,
          y,
          width: nodeWidth,
          height: NODE_HEIGHT,
          hasDependency: index.dependencyNodeIds.has(item.id),
          dependencyCount: index.dependencyCountById.get(item.id) ?? 0,
          hasChildren,
          isCollapsed,
          hiddenDescendantCount: hiddenDescendantCountMap.get(item.id) ?? 0,
          healthFlags: index.healthFlagsById.get(item.id) ?? [],
          progress: index.progressById.get(item.id) ?? null,
        };
        nodes.push(layoutNode);
        nodeById.set(item.id, layoutNode);
      }

      currentLaneY += laneHeight + LANE_GAP;
    }

    // Build edges
    const edges: GraphEdge[] = [];
    const dependencyEdgeIds = new Set<string>();
    const hierarchyEdgeSeen = new Set<string>();

    // 1. Same-board Hierarchy edges
    for (const [parentId, childIds] of index.sameBoardChildrenMap.entries()) {
      const parentNode = nodeById.get(parentId);
      if (!parentNode) {
        continue;
      }
      for (const childId of childIds) {
        const childNode = nodeById.get(childId);
        if (!childNode) {
          continue;
        }
        const edgeId = `h-${parentId}-${childId}`;
        if (hierarchyEdgeSeen.has(edgeId)) {
          continue;
        }
        hierarchyEdgeSeen.add(edgeId);

        const startX = parentNode.x + parentNode.width;
        const startY = parentNode.y + parentNode.height / 2;
        const endX = childNode.x;
        const endY = childNode.y + childNode.height / 2;
        const dx = Math.max(40, (endX - startX) * 0.5);

        const path = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;

        edges.push({
          id: edgeId,
          sourceId: parentId,
          targetId: childId,
          kind: 'hierarchy',
          isCrossBoard: false,
          path,
          labelX: (startX + endX) / 2,
          labelY: (startY + endY) / 2,
        });
      }
    }

    // 2. Dependency & Cross-Board edges with dynamic right-gutter & staggered pills
    let sameTierArcIndex = 0;
    let crossTierIndex = 0;
    let maxRightExtent = CANVAS_PADDING_X + laneWidth + BASE_RIGHT_PADDING;

    for (const dep of index.dependencyPairs) {
      const sourceNode = nodeById.get(dep.sourceId);
      const targetNode = nodeById.get(dep.targetId);
      if (!sourceNode || !targetNode) {
        continue;
      }

      const edgeId = `d-${dep.sourceId}-${dep.targetId}`;
      dependencyEdgeIds.add(edgeId);

      const labelWidth = Math.max(92, dep.label.length * 6.8 + 24);
      let path: string;
      let labelX: number;
      let labelY: number;

      if (sourceNode.tierIndex === targetNode.tierIndex) {
        const startX = sourceNode.x + sourceNode.width;
        const startY = sourceNode.y + sourceNode.height / 2;
        const endX = targetNode.x + targetNode.width;
        const endY = targetNode.y + targetNode.height / 2;
        const laneRightEdge = CANVAS_PADDING_X + laneWidth;
        const arcOffset = 56 + sameTierArcIndex * 34;
        const controlX = Math.max(startX, endX, laneRightEdge) + arcOffset;
        sameTierArcIndex++;

        path = `M ${startX} ${startY} C ${controlX} ${startY}, ${controlX} ${endY}, ${endX} ${endY}`;
        // Bezier midpoint at t=0.5: 0.125*start + 0.75*control + 0.125*end
        labelX = 0.25 * Math.max(startX, endX) + 0.75 * controlX;
        labelY = (startY + endY) / 2;
        maxRightExtent = Math.max(maxRightExtent, labelX + labelWidth / 2 + 28);
      } else {
        const goingDown = sourceNode.y < targetNode.y;
        const startX = sourceNode.x + sourceNode.width / 2;
        const startY = goingDown ? sourceNode.y + sourceNode.height : sourceNode.y;
        const endX = targetNode.x + targetNode.width / 2;
        const endY = goingDown ? targetNode.y : targetNode.y + targetNode.height;
        const stagger = ((crossTierIndex % 5) - 2) * 18;
        const midY = (startY + endY) / 2 + stagger;
        crossTierIndex++;

        path = `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;
        labelX = (startX + endX) / 2;
        labelY = midY;
      }

      edges.push({
        id: edgeId,
        sourceId: dep.sourceId,
        targetId: dep.targetId,
        kind: 'dependency',
        label: dep.label,
        isCrossBoard: dep.isCrossBoard,
        path,
        labelX,
        labelY,
        labelWidth,
      });
    }

    const canvasWidth = Math.max(CANVAS_PADDING_X * 2 + laneWidth + BASE_RIGHT_PADDING, maxRightExtent);
    const canvasHeight = Math.max(
      360,
      swimlanes.length > 0 ? currentLaneY - LANE_GAP + CANVAS_PADDING_BOTTOM : 360
    );

    return {
      swimlanes,
      nodes,
      edges,
      tiers,
      canvasWidth,
      canvasHeight,
      dependencyNodeIds: index.dependencyNodeIds,
      dependencyEdgeIds,
    };
  }

  private layoutLaneItems(
    laneItems: AdoWorkItem[],
    laneIdSet: Set<number>,
    parentMap: Map<number, number[]>,
    childrenMap: Map<number, number[]>,
    collapsedNodes: ReadonlySet<number>,
    maxDepth?: CollapseDepth
  ): {
    visibleItems: AdoWorkItem[];
    relativeYMap: Map<number, number>;
    hasChildrenSet: Set<number>;
    hiddenDescendantCountMap: Map<number, number>;
  } {
    const byId = new Map<number, AdoWorkItem>(laneItems.map((i) => [i.id, i]));
    const yMap = new Map<number, number>();
    const visibleItems: AdoWorkItem[] = [];
    const visited = new Set<number>();
    const hasChildrenSet = new Set<number>();
    const hiddenDescendantCountMap = new Map<number, number>();

    const maxRootRank = this.getMaxRootRank(maxDepth);

    const countDescendants = (id: number, seen: Set<number>): number => {
      let count = 0;
      const kids = (childrenMap.get(id) ?? []).filter((cid) => laneIdSet.has(cid));
      for (const cid of kids) {
        if (!seen.has(cid)) {
          seen.add(cid);
          count += 1 + countDescendants(cid, seen);
        }
      }
      return count;
    };

    const roots = laneItems
      .filter((item) => {
        const parents = parentMap.get(item.id) ?? [];
        const isRoot = !parents.some((p) => laneIdSet.has(p));
        if (!isRoot) {
          return false;
        }
        return this.getTierRank(item.type) <= maxRootRank;
      })
      .sort((a, b) => a.id - b.id);

    let nextLeafY = 0;

    const placeSubtree = (itemId: number): number => {
      if (visited.has(itemId)) {
        return yMap.get(itemId) ?? 0;
      }
      visited.add(itemId);
      const item = byId.get(itemId);
      if (item) {
        visibleItems.push(item);
      }

      const laneChildren = (childrenMap.get(itemId) ?? [])
        .filter((cid) => laneIdSet.has(cid) && !visited.has(cid))
        .sort((a, b) => a - b);

      if (laneChildren.length > 0) {
        hasChildrenSet.add(itemId);
      }

      if (laneChildren.length === 0 || collapsedNodes.has(itemId)) {
        if (laneChildren.length > 0 && collapsedNodes.has(itemId)) {
          hiddenDescendantCountMap.set(itemId, countDescendants(itemId, new Set<number>([itemId])));
        }
        const y = nextLeafY;
        nextLeafY += NODE_HEIGHT + ROW_GAP;
        yMap.set(itemId, y);
        return y;
      }

      const childYs = laneChildren.map((cid) => placeSubtree(cid));
      const minY = Math.min(...childYs);
      const maxY = Math.max(...childYs);
      const centerY = (minY + maxY) / 2;
      yMap.set(itemId, centerY);
      return centerY;
    };

    for (const root of roots) {
      placeSubtree(root.id);
    }

    // Any disconnected cycle or unvisited root-less item within the active depth ceiling
    for (const item of laneItems) {
      if (!visited.has(item.id) && this.getTierRank(item.type) <= maxRootRank) {
        const parents = parentMap.get(item.id) ?? [];
        const hasParentInLane = parents.some((p) => laneIdSet.has(p));
        if (!hasParentInLane) {
          placeSubtree(item.id);
        }
      }
    }

    return {
      visibleItems,
      relativeYMap: yMap,
      hasChildrenSet,
      hiddenDescendantCountMap,
    };
  }

  private getTierRank(type: WorkItemType): number {
    return ALL_TIERS.indexOf(type);
  }

  private getMaxRootRank(depth?: CollapseDepth): number {
    switch (depth) {
      case 'epic':
        return ALL_TIERS.indexOf('Epic');
      case 'feature':
        return ALL_TIERS.indexOf('Feature');
      default:
        return ALL_TIERS.length - 1;
    }
  }
}
