import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AdoWorkItem,
  CollapseDepth,
  ForestLayoutResult,
  GraphEdge,
  HealthFlag,
  LayoutNode,
  LineageFocus,
  WORK_ITEM_TYPE_LABELS,
  WorkItemType,
} from '@models/work-item.model';

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.5;

const HEALTH_LABELS: Record<HealthFlag, string> = {
  'missing-ac': 'Missing AC',
  orphan: 'Orphan',
  blocked: 'Blocked',
  'skipped-tier': 'Skipped Tier',
  'no-children': 'No Children',
};

@Component({
  selector: 'app-forest-canvas',
  imports: [],
  templateUrl: './forest-canvas.component.html',
  styleUrl: './forest-canvas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForestCanvasComponent {
  readonly scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');

  readonly layout = input.required<ForestLayoutResult>();
  readonly selectedItemId = input<number | null>(null);
  readonly lineageFocus = input<LineageFocus | null>(null);
  readonly dependenciesOnly = input<boolean>(false);
  readonly stakeholderMode = input<boolean>(false);
  readonly activeDepth = input<CollapseDepth>('all');
  readonly hasAnyCollapsed = input<boolean>(false);
  readonly focusRequest = input<{ itemId: number; seq: number } | null>(null);

  readonly selectNode = output<number>();
  readonly canvasClick = output<void>();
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

  readonly zoom = signal(1);
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly legendExpandedMobile = signal(false);
  readonly isPanning = signal(false);
  readonly hoveredNodeId = signal<number | null>(null);

  readonly hierarchyEdges = computed(() =>
    this.layout().edges.filter((edge) => edge.kind === 'hierarchy'),
  );

  readonly dependencyEdges = computed(() =>
    this.layout().edges.filter((edge) => edge.kind === 'dependency'),
  );

  readonly tierDividers = computed<number[]>(() => {
    const tiers = this.layout().tiers;
    const dividers: number[] = [];
    for (let i = 0; i < tiers.length - 1; i++) {
      const rightEdge = tiers[i].x + tiers[i].width;
      const nextLeftEdge = tiers[i + 1].x;
      dividers.push((rightEdge + nextLeftEdge) / 2);
    }
    return dividers;
  });

  readonly isEmpty = computed(
    () => this.layout().nodes.length === 0 && this.layout().swimlanes.length === 0,
  );

  private didDrag = false;
  private panStartX = 0;
  private panStartY = 0;
  private panStartScrollLeft = 0;
  private panStartScrollTop = 0;
  private lastHandledFocusSeq = -1;

  constructor() {
    effect(() => {
      const req = this.focusRequest();
      if (!req || req.seq === this.lastHandledFocusSeq) {
        return;
      }

      const node = this.layout().nodes.find((n) => n.item.id === req.itemId);
      const container = this.scrollContainer()?.nativeElement;
      if (!node || !container) {
        return;
      }

      this.lastHandledFocusSeq = req.seq;
      if (typeof container.scrollTo !== 'function') {
        return;
      }

      const currentZoom = untracked(() => this.zoom());
      const centerX = (node.x + node.width / 2) * currentZoom;
      const centerY = (node.y + node.height / 2) * currentZoom;
      const left = Math.max(0, centerX - container.clientWidth / 2);
      const top = Math.max(0, centerY - container.clientHeight / 2);
      container.scrollTo({ left, top, behavior: 'smooth' });
    });
  }

  onSetDepth(event: MouseEvent, depth: CollapseDepth): void {
    event.stopPropagation();
    this.collapseDepthChange.emit(depth);
  }

  zoomIn(event: MouseEvent): void {
    event.stopPropagation();
    this.zoom.update((z) => Math.min(MAX_ZOOM, Math.round((z + 0.15) * 100) / 100));
  }

  zoomOut(event: MouseEvent): void {
    event.stopPropagation();
    this.zoom.update((z) => Math.max(MIN_ZOOM, Math.round((z - 0.15) * 100) / 100));
  }

  resetZoom(event: MouseEvent): void {
    event.stopPropagation();
    this.zoom.set(1);
  }

  fitToWidth(event: MouseEvent): void {
    event.stopPropagation();
    const containerWidth = this.scrollContainer()?.nativeElement.clientWidth ?? 0;
    const canvasWidth = this.layout().canvasWidth;
    if (containerWidth > 0 && canvasWidth > 0) {
      const fitted = (containerWidth - 16) / canvasWidth;
      this.zoom.set(Math.max(MIN_ZOOM, Math.min(1, Math.round(fitted * 100) / 100)));
    }
  }

  toggleMobileLegend(event: MouseEvent): void {
    event.stopPropagation();
    this.legendExpandedMobile.update((open) => !open);
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, .node-card')) {
      return;
    }

    const container = this.scrollContainer()?.nativeElement;
    if (!container) {
      return;
    }

    this.didDrag = false;
    this.panStartX = event.clientX;
    this.panStartY = event.clientY;
    this.panStartScrollLeft = container.scrollLeft;
    this.panStartScrollTop = container.scrollTop;
    this.isPanning.set(true);

    if (typeof container.setPointerCapture === 'function') {
      try {
        container.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic pointer events without an active pointer ID
      }
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }

    const container = this.scrollContainer()?.nativeElement;
    if (!container) {
      return;
    }

    const dx = event.clientX - this.panStartX;
    const dy = event.clientY - this.panStartY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.didDrag = true;
    }

    container.scrollLeft = this.panStartScrollLeft - dx;
    container.scrollTop = this.panStartScrollTop - dy;
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }

    const container = this.scrollContainer()?.nativeElement;
    if (
      container &&
      typeof container.hasPointerCapture === 'function' &&
      container.hasPointerCapture(event.pointerId)
    ) {
      container.releasePointerCapture(event.pointerId);
    }

    this.isPanning.set(false);
  }

  onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }

    event.preventDefault();
    const step = Math.max(-0.12, Math.min(0.12, -event.deltaY * 0.0015));
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom() + step));
    this.zoom.set(Math.round(next * 1000) / 1000);
  }

  onNodeClick(event: MouseEvent, nodeId: number): void {
    event.stopPropagation();
    this.selectNode.emit(nodeId);
  }

  onNodeKeydown(event: Event, nodeId: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.selectNode.emit(nodeId);
  }

  onNodeMouseEnter(nodeId: number): void {
    this.hoveredNodeId.set(nodeId);
  }

  onNodeMouseLeave(nodeId: number): void {
    if (this.hoveredNodeId() === nodeId) {
      this.hoveredNodeId.set(null);
    }
  }

  onToggleNodeCollapse(event: MouseEvent, nodeId: number): void {
    event.stopPropagation();
    this.toggleNodeCollapse.emit(nodeId);
  }

  onToggleLaneCollapse(event: MouseEvent, laneId: string): void {
    event.stopPropagation();
    this.toggleLaneCollapse.emit(laneId);
  }

  onCollapseAll(event: MouseEvent): void {
    event.stopPropagation();
    this.collapseAll.emit();
  }

  onExpandAll(event: MouseEvent): void {
    event.stopPropagation();
    this.expandAll.emit();
  }

  onBackgroundClick(): void {
    if (this.didDrag) {
      this.didDrag = false;
      return;
    }
    this.canvasClick.emit();
  }

  isNodeSelected(node: LayoutNode): boolean {
    return this.selectedItemId() === node.item.id;
  }

  isNodeDimmed(node: LayoutNode): boolean {
    const focus = this.lineageFocus();
    return focus !== null && !focus.nodeIds.has(node.item.id);
  }

  isEdgeHighlighted(edge: GraphEdge): boolean {
    const focus = this.lineageFocus();
    if (focus?.edgeIds.has(edge.id)) {
      return true;
    }
    const hovered = this.hoveredNodeId();
    return hovered !== null && (edge.sourceId === hovered || edge.targetId === hovered);
  }

  isEdgeDimmed(edge: GraphEdge): boolean {
    const focus = this.lineageFocus();
    const hovered = this.hoveredNodeId();
    const dimmedByFocus = focus !== null && !focus.edgeIds.has(edge.id);
    const dimmedByHover = hovered !== null && edge.sourceId !== hovered && edge.targetId !== hovered;
    return dimmedByFocus || dimmedByHover;
  }

  getTierBorderClass(type: string): string {
    return 'tier-border-' + type.toLowerCase();
  }

  getStateClass(state: string): string {
    return 'state-' + state.toLowerCase().replace(/\s+/g, '-');
  }

  getHealthLabel(flag: HealthFlag): string {
    return HEALTH_LABELS[flag];
  }

  getTierLabel(type: WorkItemType): string {
    return WORK_ITEM_TYPE_LABELS[type];
  }

  getDisplayType(item: AdoWorkItem): string {
    if (item.adoWorkItemType === 'Bug' || item.adoWorkItemType === 'Spike') {
      return item.adoWorkItemType;
    }
    return item.type;
  }
}
