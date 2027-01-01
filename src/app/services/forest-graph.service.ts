import { Injectable } from '@angular/core';
import { ADO_FOREST_CONFIG } from '@config/ado.config';
import {
  AdoWorkItem,
  ForestFilterState,
  ForestGraphIndex,
  ForestLayoutResult,
  ForestSummaryMetrics,
  HealthFlag,
  LineageFocus,
  ProgressRollup,
  RawDependencyPair,
  ResolvedLink,
  TierSummaryRow,
  WorkItemType,
} from '@models/work-item.model';

@Injectable({ providedIn: 'root' })
export class ForestGraphService {
  private readonly closedStates = new Set(
    ADO_FOREST_CONFIG.closedStates.map((s) => s.toLowerCase())
  );
  private readonly completedStates = new Set(
    ADO_FOREST_CONFIG.completedStates.map((s) => s.toLowerCase())
  );
  private readonly blockedStates = new Set(
    ADO_FOREST_CONFIG.blockedStates.map((s) => s.toLowerCase())
  );

  buildIndex(items: AdoWorkItem[]): ForestGraphIndex {
    const byId = new Map<number, AdoWorkItem>(items.map((item) => [item.id, item]));
    const parentMap = new Map<number, number[]>();
    const childrenMap = new Map<number, number[]>();
    const sameBoardParentMap = new Map<number, number[]>();
    const sameBoardChildrenMap = new Map<number, number[]>();

    for (const item of items) {
      for (const rel of item.relations) {
        const target = byId.get(rel.targetId);
        if (!target) {
          continue;
        }
        const sameBoard = item.areaPath === target.areaPath;

        if (rel.rel === 'System.LinkTypes.Hierarchy-Forward') {
          this.addUnique(childrenMap, item.id, target.id);
          this.addUnique(parentMap, target.id, item.id);
          if (sameBoard) {
            this.addUnique(sameBoardChildrenMap, item.id, target.id);
            this.addUnique(sameBoardParentMap, target.id, item.id);
          }
        } else if (rel.rel === 'System.LinkTypes.Hierarchy-Reverse') {
          this.addUnique(parentMap, item.id, target.id);
          this.addUnique(childrenMap, target.id, item.id);
          if (sameBoard) {
            this.addUnique(sameBoardParentMap, item.id, target.id);
            this.addUnique(sameBoardChildrenMap, target.id, item.id);
          }
        }
      }
    }

    // Deduplicated dependency & cross-board pairs
    const dependencyPairs: RawDependencyPair[] = [];
    const depPairSet = new Set<string>();

    for (const item of items) {
      for (const rel of item.relations) {
        const target = byId.get(rel.targetId);
        if (!target) {
          continue;
        }
        const isCrossBoard = item.areaPath !== target.areaPath;

        if (rel.rel === 'System.LinkTypes.Dependency-Reverse') {
          const key = `dep:${item.id}->${target.id}`;
          if (!depPairSet.has(key)) {
            depPairSet.add(key);
            dependencyPairs.push({
              sourceId: item.id,
              targetId: target.id,
              label: 'Depends On',
              isCrossBoard,
              comment: rel.comment,
            });
          }
        } else if (rel.rel === 'System.LinkTypes.Dependency-Forward') {
          const key = `dep:${target.id}->${item.id}`;
          if (!depPairSet.has(key)) {
            depPairSet.add(key);
            dependencyPairs.push({
              sourceId: target.id,
              targetId: item.id,
              label: 'Depends On',
              isCrossBoard,
              comment: rel.comment,
            });
          }
        } else if (rel.rel === 'System.LinkTypes.Related' && isCrossBoard) {
          const minId = Math.min(item.id, target.id);
          const maxId = Math.max(item.id, target.id);
          const key = `rel:${minId}<->${maxId}`;
          if (!depPairSet.has(key)) {
            depPairSet.add(key);
            dependencyPairs.push({
              sourceId: item.id,
              targetId: target.id,
              label: 'Related (Cross-Board)',
              isCrossBoard: true,
              comment: rel.comment,
            });
          }
        } else if (rel.rel === 'System.LinkTypes.Hierarchy-Reverse' && isCrossBoard) {
          const key = `xh:${item.id}->${target.id}`;
          if (!depPairSet.has(key)) {
            depPairSet.add(key);
            dependencyPairs.push({
              sourceId: item.id,
              targetId: target.id,
              label: 'Cross-Board Parent',
              isCrossBoard: true,
              comment: rel.comment,
            });
          }
        } else if (rel.rel === 'System.LinkTypes.Hierarchy-Forward' && isCrossBoard) {
          const key = `xh:${target.id}->${item.id}`;
          if (!depPairSet.has(key)) {
            depPairSet.add(key);
            dependencyPairs.push({
              sourceId: target.id,
              targetId: item.id,
              label: 'Cross-Board Parent',
              isCrossBoard: true,
              comment: rel.comment,
            });
          }
        }
      }
    }

    const dependencyNodeIds = new Set<number>();
    const dependencyCountById = new Map<number, number>();
    for (const pair of dependencyPairs) {
      dependencyNodeIds.add(pair.sourceId);
      dependencyNodeIds.add(pair.targetId);
      dependencyCountById.set(pair.sourceId, (dependencyCountById.get(pair.sourceId) ?? 0) + 1);
      dependencyCountById.set(pair.targetId, (dependencyCountById.get(pair.targetId) ?? 0) + 1);
    }

    // Health flags per item
    const expectedParentTypes: Partial<Record<WorkItemType, WorkItemType[]>> = {
      Story: ['Feature'],
      Feature: ['Epic'],
    };

    const healthFlagsById = new Map<number, HealthFlag[]>();
    for (const item of items) {
      const flags: HealthFlag[] = [];
      const stateLower = item.state.toLowerCase();
      const parentIds = parentMap.get(item.id) ?? [];
      const childIds = childrenMap.get(item.id) ?? [];

      if (this.blockedStates.has(stateLower)) {
        flags.push('blocked');
      }

      if (item.type === 'Story' && !this.hasTextContent(item.acceptanceCriteria)) {
        flags.push('missing-ac');
      }

      // Orphan: Feature or Story with no parent at all (Epics are valid roots)
      if (item.type !== 'Epic' && parentIds.length === 0) {
        flags.push('orphan');
      }

      // Skipped Tier: has a parent, but parent is not an expected tier above
      const allowedParents = expectedParentTypes[item.type];
      if (allowedParents && parentIds.length > 0) {
        const hasExpectedParent = parentIds.some((pid) => {
          const pType = byId.get(pid)?.type;
          return pType !== undefined && allowedParents.includes(pType);
        });
        if (!hasExpectedParent) {
          flags.push('skipped-tier');
        }
      }

      // No Children: container tier with zero child items
      if (item.type !== 'Story' && childIds.length === 0) {
        flags.push('no-children');
      }

      healthFlagsById.set(item.id, flags);
    }

    // Progress rollups (completed descendants / total descendants, preferring leaf Stories or direct descendants)
    const progressById = new Map<number, ProgressRollup>();
    for (const item of items) {
      const descendants = this.collectDescendants(item.id, sameBoardChildrenMap);
      if (descendants.length === 0) {
        continue;
      }
      const leafItems = descendants.filter(
        (id) => (sameBoardChildrenMap.get(id)?.length ?? 0) === 0
      );
      const tracked = leafItems.length > 0 ? leafItems : descendants;
      let completed = 0;
      for (const id of tracked) {
        const desc = byId.get(id);
        if (desc && this.isCompletedState(desc.state)) {
          completed++;
        }
      }
      progressById.set(item.id, {
        completed,
        total: tracked.length,
        percent: Math.round((completed / tracked.length) * 100),
      });
    }

    return {
      byId,
      parentMap,
      childrenMap,
      sameBoardChildrenMap,
      sameBoardParentMap,
      dependencyPairs,
      dependencyNodeIds,
      dependencyCountById,
      healthFlagsById,
      progressById,
    };
  }

  filterScopeItems(
    items: AdoWorkItem[],
    filters: Pick<ForestFilterState, 'search' | 'hideClosed' | 'areaPaths'>
  ): AdoWorkItem[] {
    const query = filters.search.trim().toLowerCase();
    const areaSet = new Set(filters.areaPaths);

    return items.filter((item) => {
      if (filters.hideClosed && this.isClosedState(item.state)) {
        return false;
      }

      if (areaSet.size > 0 && !areaSet.has(item.areaPath)) {
        return false;
      }

      if (query) {
        const idMatch = `#${item.id}`.includes(query) || String(item.id).includes(query);
        const titleMatch = item.title.toLowerCase().includes(query);
        const ownerMatch = item.owner.toLowerCase().includes(query);
        const areaMatch = item.areaPath.toLowerCase().includes(query);
        const tagMatch = item.tags.some((t) => t.toLowerCase().includes(query));
        if (!idMatch && !titleMatch && !ownerMatch && !areaMatch && !tagMatch) {
          return false;
        }
      }

      return true;
    });
  }

  filterItems(
    items: AdoWorkItem[],
    filters: ForestFilterState,
    index: ForestGraphIndex
  ): AdoWorkItem[] {
    const scoped = this.filterScopeItems(items, filters);
    const typeSet = new Set(filters.workItemTypes);
    const healthSet = new Set(filters.healthFilters);

    return scoped.filter((item) => {
      if (typeSet.size > 0 && !typeSet.has(item.type)) {
        return false;
      }

      if (healthSet.size > 0) {
        const itemFlags = index.healthFlagsById.get(item.id) ?? [];
        if (!itemFlags.some((f) => healthSet.has(f))) {
          return false;
        }
      }

      return true;
    });
  }

  computeSummaryMetrics(
    scopedItems: AdoWorkItem[],
    fullIndex: ForestGraphIndex
  ): ForestSummaryMetrics {
    const orderedTypes: WorkItemType[] = ['Epic', 'Feature', 'Story'];
    const scopedIds = new Set(scopedItems.map((i) => i.id));
    const tiers: TierSummaryRow[] = orderedTypes.map((type) => ({
      type,
      total: 0,
      done: 0,
      active: 0,
      orphanCount: 0,
    }));
    const rowByType = new Map<WorkItemType, TierSummaryRow>(tiers.map((r) => [r.type, r]));

    let totalOrphans = 0;
    let missingAcCount = 0;
    let blockedCount = 0;
    let skippedTierCount = 0;
    let noChildrenCount = 0;

    for (const item of scopedItems) {
      const flags = fullIndex.healthFlagsById.get(item.id) ?? [];
      const row = rowByType.get(item.type);
      if (row) {
        row.total++;
        if (this.isCompletedState(item.state)) {
          row.done++;
        } else {
          row.active++;
        }
        if (flags.includes('orphan')) {
          row.orphanCount++;
          totalOrphans++;
        }
      }
      if (flags.includes('missing-ac')) {
        missingAcCount++;
      }
      if (flags.includes('blocked')) {
        blockedCount++;
      }
      if (flags.includes('skipped-tier')) {
        skippedTierCount++;
      }
      if (flags.includes('no-children')) {
        noChildrenCount++;
      }
    }

    const crossBoardDependencyCount = fullIndex.dependencyPairs.filter(
      (pair) => scopedIds.has(pair.sourceId) && scopedIds.has(pair.targetId)
    ).length;

    return {
      totalItems: scopedItems.length,
      tiers,
      totalOrphans,
      missingAcCount,
      blockedCount,
      skippedTierCount,
      noChildrenCount,
      crossBoardDependencyCount,
    };
  }

  getResolvedLinks(item: AdoWorkItem, allItems: AdoWorkItem[]): ResolvedLink[] {
    const byId = new Map<number, AdoWorkItem>(allItems.map((w) => [w.id, w]));
    const resolved: ResolvedLink[] = [];
    const seen = new Set<string>();

    for (const rel of item.relations) {
      const target = byId.get(rel.targetId);
      if (!target) {
        continue;
      }

      const isCrossBoard = target.areaPath !== item.areaPath;

      if (rel.rel === 'System.LinkTypes.Hierarchy-Forward') {
        const key = `out-h-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: isCrossBoard ? 'dependency' : 'hierarchy',
            relationLabel: isCrossBoard ? 'Cross-Board Child' : 'Child',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Hierarchy-Reverse') {
        const key = `in-h-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'incoming',
            kind: isCrossBoard ? 'dependency' : 'hierarchy',
            relationLabel: isCrossBoard ? 'Cross-Board Parent' : 'Parent',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Dependency-Reverse') {
        const key = `out-d-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: 'dependency',
            relationLabel: 'Depends On',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Dependency-Forward') {
        const key = `in-d-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'incoming',
            kind: 'dependency',
            relationLabel: 'Blocks',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Related') {
        const key = `out-r-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: 'dependency',
            relationLabel: 'Related',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      }
    }

    return resolved;
  }

  getDependencyLinks(item: AdoWorkItem, byId: Map<number, AdoWorkItem>): ResolvedLink[] {
    const resolved: ResolvedLink[] = [];
    const seen = new Set<string>();

    for (const rel of item.relations) {
      const target = byId.get(rel.targetId);
      if (!target) {
        continue;
      }
      const isCrossBoard = target.areaPath !== item.areaPath;

      if (rel.rel === 'System.LinkTypes.Dependency-Reverse') {
        const key = `out-d-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: 'dependency',
            relationLabel: 'Depends On',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Dependency-Forward') {
        const key = `in-d-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'incoming',
            kind: 'dependency',
            relationLabel: 'Blocks',
            targetItem: target,
            isCrossBoard,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Related' && isCrossBoard) {
        const key = `rel-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: 'dependency',
            relationLabel: 'Related',
            targetItem: target,
            isCrossBoard: true,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Hierarchy-Reverse' && isCrossBoard) {
        const key = `xh-in-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'incoming',
            kind: 'dependency',
            relationLabel: 'Cross-Board Parent',
            targetItem: target,
            isCrossBoard: true,
            comment: rel.comment,
          });
        }
      } else if (rel.rel === 'System.LinkTypes.Hierarchy-Forward' && isCrossBoard) {
        const key = `xh-out-${target.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          resolved.push({
            direction: 'outgoing',
            kind: 'dependency',
            relationLabel: 'Cross-Board Child',
            targetItem: target,
            isCrossBoard: true,
            comment: rel.comment,
          });
        }
      }
    }

    return resolved;
  }

  computeLineageFocus(
    selectedId: number | null,
    layout: ForestLayoutResult,
    index: ForestGraphIndex
  ): LineageFocus | null {
    if (selectedId === null) {
      return null;
    }

    const nodeIds = new Set<number>([selectedId]);

    // Walk ancestors (same-board and cross-board)
    const upQueue = [selectedId];
    while (upQueue.length > 0) {
      const current = upQueue.shift()!;
      for (const parentId of index.parentMap.get(current) ?? []) {
        if (!nodeIds.has(parentId)) {
          nodeIds.add(parentId);
          upQueue.push(parentId);
        }
      }
    }

    // Walk descendants
    const downQueue = [selectedId];
    while (downQueue.length > 0) {
      const current = downQueue.shift()!;
      for (const childId of index.childrenMap.get(current) ?? []) {
        if (!nodeIds.has(childId)) {
          nodeIds.add(childId);
          downQueue.push(childId);
        }
      }
    }

    // Include direct dependency neighbours of the selected node (and its lineage)
    for (const pair of index.dependencyPairs) {
      if (pair.sourceId === selectedId) {
        nodeIds.add(pair.targetId);
      } else if (pair.targetId === selectedId) {
        nodeIds.add(pair.sourceId);
      }
    }

    const edgeIds = new Set<string>();
    for (const edge of layout.edges) {
      if (nodeIds.has(edge.sourceId) && nodeIds.has(edge.targetId)) {
        edgeIds.add(edge.id);
      }
    }

    return { nodeIds, edgeIds };
  }

  computeGroupProgress(items: AdoWorkItem[]): ProgressRollup | null {
    const stories = items.filter((i) => i.type === 'Story');
    const tracked = stories.length > 0 ? stories : items;
    if (tracked.length === 0) {
      return null;
    }
    let completed = 0;
    for (const item of tracked) {
      if (this.isCompletedState(item.state)) {
        completed++;
      }
    }
    return {
      completed,
      total: tracked.length,
      percent: Math.round((completed / tracked.length) * 100),
    };
  }

  isClosedState(state: string): boolean {
    return this.closedStates.has(state.toLowerCase());
  }

  isCompletedState(state: string): boolean {
    return this.completedStates.has(state.toLowerCase());
  }

  private collectDescendants(rootId: number, childrenMap: Map<number, number[]>): number[] {
    const result: number[] = [];
    const seen = new Set<number>([rootId]);
    const queue = [...(childrenMap.get(rootId) ?? [])];

    while (queue.length > 0) {
      const id = queue.shift()!;
      if (seen.has(id)) {
        continue;
      }
      seen.add(id);
      result.push(id);
      for (const childId of childrenMap.get(id) ?? []) {
        if (!seen.has(childId)) {
          queue.push(childId);
        }
      }
    }
    return result;
  }

  private hasTextContent(value?: string): boolean {
    if (!value) {
      return false;
    }
    const stripped = value.replace(/<[^>]*>/g, '').trim();
    return stripped.length > 0;
  }

  private addUnique(map: Map<number, number[]>, key: number, value: number): void {
    const list = map.get(key);
    if (!list) {
      map.set(key, [value]);
    } else if (!list.includes(value)) {
      list.push(value);
    }
  }
}
