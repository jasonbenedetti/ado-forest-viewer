import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import {
  AdoWorkItem,
  CollapseDepth,
  ForestLayoutResult,
  HealthFlag,
  LayoutNode,
  LineageFocus,
  ResolvedLink,
  SwimlaneLayout,
} from '@models/work-item.model';
import { ForestGraphService } from '@services/forest-graph.service';

export interface TreeListRow {
  node: LayoutNode;
  depth: number;
  dependencyLinks: ResolvedLink[];
}

export interface SwimlaneTreeGroup {
  lane: SwimlaneLayout;
  rows: TreeListRow[];
}

const HEALTH_LABELS: Record<HealthFlag, string> = {
  'missing-ac': 'Missing AC',
  orphan: 'Orphan',
  blocked: 'Blocked',
  'skipped-tier': 'Skipped Tier',
  'no-children': 'No Children',
};

@Component({
  selector: 'app-forest-list',
  imports: [],
  templateUrl: './forest-list.component.html',
  styleUrl: './forest-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForestListComponent {
  private readonly graphService = inject(ForestGraphService);

  readonly layout = input.required<ForestLayoutResult>();
  readonly allItems = input<AdoWorkItem[]>([]);
  readonly selectedItemId = input<number | null>(null);
  readonly lineageFocus = input<LineageFocus | null>(null);
  readonly dependenciesOnly = input<boolean>(false);
  readonly stakeholderMode = input<boolean>(false);
  readonly activeDepth = input<CollapseDepth>('all');
  readonly hasAnyCollapsed = input<boolean>(false);

  readonly selectNode = output<number>();
  readonly toggleNodeCollapse = output<number>();
  readonly toggleLaneCollapse = output<string>();
  readonly collapseDepthChange = output<CollapseDepth>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();

  readonly depthOptions: ReadonlyArray<{ depth: CollapseDepth; label: string }> = [
    { depth: 'epic', label: 'Epics' },
    { depth: 'feature', label: 'Features' },
    { depth: 'all', label: 'All' },
  ];

  readonly swimlaneGroups = computed<SwimlaneTreeGroup[]>(() => {
    const currentLayout = this.layout();
    const byId = new Map<number, AdoWorkItem>(this.allItems().map((item) => [item.id, item]));
    for (const node of currentLayout.nodes) {
      if (!byId.has(node.item.id)) {
        byId.set(node.item.id, node.item);
      }
    }

    const nodesByLane = new Map<string, LayoutNode[]>();
    for (const node of currentLayout.nodes) {
      const list = nodesByLane.get(node.swimlaneId);
      if (list) {
        list.push(node);
      } else {
        nodesByLane.set(node.swimlaneId, [node]);
      }
    }

    return currentLayout.swimlanes.map((lane) => {
      if (lane.isCollapsed) {
        return { lane, rows: [] };
      }

      const laneNodes = nodesByLane.get(lane.id) ?? [];
      const laneNodeById = new Map<number, LayoutNode>(laneNodes.map((n) => [n.item.id, n]));
      const childrenMap = new Map<number, number[]>();
      const hasVisibleParent = new Set<number>();

      for (const node of laneNodes) {
        for (const rel of node.item.relations) {
          if (rel.rel === 'System.LinkTypes.Hierarchy-Forward' && laneNodeById.has(rel.targetId)) {
            const list = childrenMap.get(node.item.id) ?? [];
            if (!list.includes(rel.targetId)) {
              list.push(rel.targetId);
              childrenMap.set(node.item.id, list);
            }
            hasVisibleParent.add(rel.targetId);
          } else if (
            rel.rel === 'System.LinkTypes.Hierarchy-Reverse' &&
            laneNodeById.has(rel.targetId)
          ) {
            const list = childrenMap.get(rel.targetId) ?? [];
            if (!list.includes(node.item.id)) {
              list.push(node.item.id);
              childrenMap.set(rel.targetId, list);
            }
            hasVisibleParent.add(node.item.id);
          }
        }
      }

      const roots = laneNodes
        .filter((n) => !hasVisibleParent.has(n.item.id))
        .sort((a, b) => a.item.id - b.item.id);

      const rows: TreeListRow[] = [];
      const visited = new Set<number>();

      const walk = (id: number, depth: number): void => {
        if (visited.has(id)) {
          return;
        }
        const node = laneNodeById.get(id);
        if (!node) {
          return;
        }
        visited.add(id);

        rows.push({
          node,
          depth,
          dependencyLinks: this.graphService.getDependencyLinks(node.item, byId),
        });

        const children = (childrenMap.get(id) ?? []).slice().sort((a, b) => a - b);
        for (const childId of children) {
          walk(childId, depth + 1);
        }
      };

      for (const root of roots) {
        walk(root.item.id, 0);
      }
      for (const node of laneNodes) {
        if (!visited.has(node.item.id)) {
          walk(node.item.id, 0);
        }
      }

      return { lane, rows };
    });
  });

  onToggleNodeCollapse(event: MouseEvent, itemId: number): void {
    event.stopPropagation();
    this.toggleNodeCollapse.emit(itemId);
  }

  onToggleLaneCollapse(event: MouseEvent, laneId: string): void {
    event.stopPropagation();
    this.toggleLaneCollapse.emit(laneId);
  }

  onCardClick(itemId: number): void {
    this.selectNode.emit(itemId);
  }

  onDependencyChipClick(event: MouseEvent, targetId: number): void {
    event.stopPropagation();
    this.selectNode.emit(targetId);
  }

  isDimmed(node: LayoutNode): boolean {
    if (this.dependenciesOnly() && !node.hasDependency) {
      return true;
    }
    const focus = this.lineageFocus();
    if (focus && !focus.nodeIds.has(node.item.id)) {
      return true;
    }
    return false;
  }

  getTierBorderClass(type: string): string {
    return 'tier-border-' + type.toLowerCase();
  }

  getTypeClass(type: string): string {
    return 'type-' + type.toLowerCase();
  }

  getStateClass(state: string): string {
    return 'state-' + state.toLowerCase().replace(/\s+/g, '-');
  }

  getHealthLabel(flag: HealthFlag): string {
    return HEALTH_LABELS[flag];
  }

  getDisplayType(item: AdoWorkItem): string {
    if (item.adoWorkItemType === 'Bug' || item.adoWorkItemType === 'Spike') {
      return item.adoWorkItemType;
    }
    return item.type;
  }
}
