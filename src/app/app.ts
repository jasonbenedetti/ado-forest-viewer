import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ForestCanvasComponent } from '@components/forest-canvas/forest-canvas.component';
import { ForestListComponent } from '@components/forest-list/forest-list.component';
import { InspectorDrawerComponent } from '@components/inspector-drawer/inspector-drawer.component';
import { ToolbarComponent } from '@components/toolbar/toolbar.component';
import {
  AdoWorkItem,
  CollapseDepth,
  DatasetId,
  DEFAULT_FILTER_STATE,
  ForestFilterState,
  ForestViewMode,
} from '@models/work-item.model';
import { AdoApiService, AdoRemoteProject } from '@services/ado-api.service';
import { AdoAuthService } from '@services/ado-auth.service';
import { AppConfigService } from '@services/app-config.service';
import { ForestDataService } from '@services/forest-data.service';
import { ForestGraphService } from '@services/forest-graph.service';
import { ForestLayoutService } from '@services/forest-layout.service';
import { UrlStateService } from '@services/url-state.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ToolbarComponent,
    ForestCanvasComponent,
    ForestListComponent,
    InspectorDrawerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  private readonly forestDataService = inject(ForestDataService);
  private readonly forestGraphService = inject(ForestGraphService);
  private readonly forestLayoutService = inject(ForestLayoutService);
  private readonly urlStateService = inject(UrlStateService);
  private readonly adoAuthService = inject(AdoAuthService);
  private readonly adoApiService = inject(AdoApiService);
  private readonly appConfigService = inject(AppConfigService);

  private static readonly PROJECTS_STORAGE_KEY = 'ado-forest:selected-projects';

  private readonly dataSub = new Subscription();
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;
  private focusSeq = 0;
  private urlSyncReady = false;

  readonly dataset = signal<DatasetId>('sample');
  readonly workItems = signal<AdoWorkItem[]>([]);
  readonly isLoadingLive = signal<boolean>(false);
  readonly liveError = signal<string | null>(null);
  readonly availableProjects = signal<AdoRemoteProject[]>([]);
  readonly selectedProjects = signal<string[]>([]);
  readonly isEntraConfigured = this.adoAuthService.isConfigured;
  readonly isAuthenticated = this.adoAuthService.isAuthenticated;
  readonly userDisplayName = this.adoAuthService.userDisplayName;
  readonly viewMode = signal<ForestViewMode>(
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 'list' : 'graph'
  );
  readonly filters = signal<ForestFilterState>({ ...DEFAULT_FILTER_STATE });
  readonly selectedItemId = signal<number | null>(null);
  readonly collapsedNodeIds = signal<ReadonlySet<number>>(new Set());
  readonly collapsedLaneIds = signal<ReadonlySet<string>>(new Set());
  readonly activeDepth = signal<CollapseDepth>('all');
  readonly depthCeiling = signal<CollapseDepth>('all');
  readonly viewportWidth = signal<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  readonly focusRequest = signal<{ itemId: number; seq: number } | null>(null);

  readonly fullIndex = computed(() => this.forestGraphService.buildIndex(this.workItems()));

  readonly availableAreaPaths = computed(() =>
    Array.from(new Set(this.workItems().map((w) => w.areaPath).filter(Boolean))).sort()
  );

  readonly scopedItems = computed(() =>
    this.forestGraphService.filterScopeItems(this.workItems(), this.filters())
  );

  readonly summaryMetrics = computed(() =>
    this.forestGraphService.computeSummaryMetrics(this.scopedItems(), this.fullIndex())
  );

  readonly filteredItems = computed(() =>
    this.forestGraphService.filterItems(this.workItems(), this.filters(), this.fullIndex())
  );

  readonly filteredIndex = computed(() =>
    this.forestGraphService.buildIndex(this.filteredItems())
  );

  readonly layout = computed(() =>
    this.forestLayoutService.computeLayout(
      this.filteredItems(),
      {
        dependenciesOnly: this.filters().dependenciesOnly,
        availableWidth: Math.max(320, this.viewportWidth()),
        maxDepth: this.depthCeiling(),
        collapsedNodeIds: this.collapsedNodeIds(),
        collapsedLaneIds: this.collapsedLaneIds(),
      },
      this.filteredIndex()
    )
  );

  readonly lineageFocus = computed(() =>
    this.forestGraphService.computeLineageFocus(
      this.selectedItemId(),
      this.layout(),
      this.filteredIndex()
    )
  );

  readonly selectedItem = computed<AdoWorkItem | null>(() => {
    const id = this.selectedItemId();
    if (id === null) {
      return null;
    }
    return this.workItems().find((item) => item.id === id) ?? null;
  });

  readonly selectedItemLinks = computed(() => {
    const item = this.selectedItem();
    if (!item) {
      return [];
    }
    return this.forestGraphService.getResolvedLinks(item, this.workItems());
  });

  readonly selectedItemHealthFlags = computed(() => {
    const id = this.selectedItemId();
    if (id === null) {
      return [];
    }
    return this.fullIndex().healthFlagsById.get(id) ?? [];
  });

  readonly selectedItemProgress = computed(() => {
    const id = this.selectedItemId();
    if (id === null) {
      return null;
    }
    return this.fullIndex().progressById.get(id) ?? null;
  });

  readonly hasAnyCollapsed = computed(
    () => this.collapsedNodeIds().size > 0 || this.collapsedLaneIds().size > 0
  );

  constructor() {
    effect(() => {
      const viewMode = this.viewMode();
      const dataset = this.dataset();
      const selectedItemId = this.selectedItemId();
      const selectedProjects = this.selectedProjects();
      const filters = this.filters();

      if (!this.urlSyncReady) {
        return;
      }

      this.urlStateService.writeToUrl({
        viewMode,
        dataset,
        selectedItemId,
        selectedProjects,
        filters,
      });
    });
  }

  ngOnInit(): void {
    const restored = this.urlStateService.readFromUrl();
    if (restored.viewMode) {
      this.viewMode.set(restored.viewMode);
    }
    this.dataset.set(restored.dataset);
    this.filters.set(restored.filters);
    this.selectedItemId.set(restored.selectedItemId);
    this.selectedProjects.set(this.resolveInitialProjects(restored.selectedProjects));

    if (restored.dataset === 'live') {
      void this.connectAndLoadLive(true);
    } else {
      this.loadDataset(restored.dataset);
      void this.adoAuthService.restoreSession();
    }
    this.urlSyncReady = true;
  }

  ngOnDestroy(): void {
    this.dataSub.unsubscribe();
    if (this.resizeTimer !== null) {
      clearTimeout(this.resizeTimer);
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.resizeTimer !== null) {
      clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = setTimeout(() => {
      if (typeof window !== 'undefined') {
        this.viewportWidth.set(window.innerWidth);
      }
      this.resizeTimer = null;
    }, 150);
  }

  onViewModeChange(mode: ForestViewMode): void {
    this.viewMode.set(mode);
  }

  onDatasetChange(dataset: DatasetId): void {
    if (this.dataset() === dataset) {
      return;
    }
    this.dataset.set(dataset);
    this.selectedItemId.set(null);
    this.collapsedNodeIds.set(new Set());
    this.collapsedLaneIds.set(new Set());
    this.activeDepth.set('all');
    this.depthCeiling.set('all');
    this.liveError.set(null);
    this.filters.set({ ...DEFAULT_FILTER_STATE, stakeholderMode: this.filters().stakeholderMode });

    if (dataset === 'live') {
      void this.connectAndLoadLive(false);
    } else {
      this.loadDataset(dataset);
    }
  }

  onApplyLiveProjects(projects: string[]): void {
    this.selectedProjects.set(projects);
    this.saveProjectsToStorage(projects);
    if (this.dataset() === 'live') {
      void this.fetchLiveWorkItems(projects);
    }
  }

  onRefreshLive(): void {
    if (this.dataset() === 'live') {
      void this.connectAndLoadLive(false);
    }
  }

  async onSignOutLive(): Promise<void> {
    await this.adoAuthService.signOut();
    this.availableProjects.set([]);
    if (this.dataset() === 'live') {
      this.onDatasetChange('sample');
    }
  }

  onFiltersChange(nextFilters: ForestFilterState): void {
    this.filters.set(nextFilters);
  }

  onResetFilters(): void {
    this.filters.set({ ...DEFAULT_FILTER_STATE });
  }

  onSelectNode(itemId: number): void {
    this.selectedItemId.set(itemId);
  }

  onNavigateToNode(itemId: number): void {
    this.ensureNodeVisible(itemId);
    this.selectedItemId.set(itemId);
    this.focusRequest.set({ itemId, seq: ++this.focusSeq });
  }

  onClearSelection(): void {
    this.selectedItemId.set(null);
  }

  onToggleNodeCollapse(itemId: number): void {
    const next = new Set(this.collapsedNodeIds());
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
    }
    this.collapsedNodeIds.set(next);
    this.activeDepth.set(next.size === 0 && this.collapsedLaneIds().size === 0 ? 'all' : 'custom');
  }

  onToggleLaneCollapse(laneId: string): void {
    const next = new Set(this.collapsedLaneIds());
    if (next.has(laneId)) {
      next.delete(laneId);
    } else {
      next.add(laneId);
    }
    this.collapsedLaneIds.set(next);
    this.activeDepth.set(next.size === 0 && this.collapsedNodeIds().size === 0 ? 'all' : 'custom');
  }

  onSetCollapseDepth(depth: CollapseDepth): void {
    if (depth === 'custom') {
      return;
    }
    this.collapsedLaneIds.set(new Set());
    if (depth === 'all') {
      this.collapsedNodeIds.set(new Set());
      this.activeDepth.set('all');
      this.depthCeiling.set('all');
      return;
    }

    const tierOrder = ['Epic', 'Feature', 'Story'] as const;
    const rankOf = (type: string): number => tierOrder.indexOf(type as (typeof tierOrder)[number]);
    const depthRankMap: Record<Exclude<CollapseDepth, 'all' | 'custom'>, number> = {
      epic: 0,
      feature: 1,
    };
    const maxRank = depthRankMap[depth];

    const index = this.filteredIndex();
    const visibleItems = this.filteredItems();
    const visibleById = new Map(visibleItems.map((i) => [i.id, i]));

    const next = new Set<number>();
    for (const item of visibleItems) {
      if (rankOf(item.type) > maxRank) {
        continue;
      }
      const childIds = index.sameBoardChildrenMap.get(item.id) ?? [];
      const hasDeeperChild = childIds.some((cid) => {
        const child = visibleById.get(cid);
        return child !== undefined && rankOf(child.type) > maxRank;
      });
      if (hasDeeperChild) {
        next.add(item.id);
      }
    }

    this.collapsedNodeIds.set(next);
    this.activeDepth.set(depth);
    this.depthCeiling.set(depth);
  }

  onExpandAll(): void {
    this.onSetCollapseDepth('all');
  }

  onCollapseAll(): void {
    this.onSetCollapseDepth('epic');
  }

  private loadDataset(dataset: 'sample' | 'scale'): void {
    const sub = this.forestDataService.getWorkItems(dataset).subscribe((items) => {
      this.workItems.set(items);
    });
    this.dataSub.add(sub);
  }

  private async connectAndLoadLive(silentOnly: boolean): Promise<void> {
    this.liveError.set(null);

    if (!this.isEntraConfigured()) {
      this.liveError.set(
        'Entra ID is not configured. Copy public/app-config.example.json to public/app-config.json with your tenantId, clientId, and orgUrl.'
      );
      this.workItems.set([]);
      return;
    }

    this.isLoadingLive.set(true);
    try {
      let signedIn = await this.adoAuthService.restoreSession();
      if (!signedIn && !silentOnly) {
        signedIn = await this.adoAuthService.signIn();
      }
      if (!signedIn) {
        this.liveError.set(
          this.adoAuthService.authError() ?? 'Sign in with your Entra ID account to load live Azure DevOps boards.'
        );
        this.workItems.set([]);
        return;
      }

      const remoteProjects = await this.adoApiService.listProjects();
      this.availableProjects.set(remoteProjects);

      const remoteNames = new Set(remoteProjects.map((p) => p.name));
      let targetProjects = this.selectedProjects().filter((name) => remoteNames.has(name));

      if (targetProjects.length === 0) {
        const defaults = this.appConfigService
          .config()
          .projects.map((p) => p.name)
          .filter((name) => remoteNames.has(name));
        targetProjects =
          defaults.length > 0 ? defaults : remoteProjects.slice(0, 3).map((p) => p.name);
        this.selectedProjects.set(targetProjects);
        this.saveProjectsToStorage(targetProjects);
      }

      await this.fetchLiveWorkItems(targetProjects);
    } catch (err) {
      this.liveError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.isLoadingLive.set(false);
    }
  }

  private async fetchLiveWorkItems(projectNames: readonly string[]): Promise<void> {
    this.liveError.set(null);
    this.isLoadingLive.set(true);
    try {
      const items = await this.adoApiService.fetchWorkItemsForProjects(projectNames);
      this.workItems.set(items);
    } catch (err) {
      this.liveError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.isLoadingLive.set(false);
    }
  }

  private resolveInitialProjects(urlProjects: string[]): string[] {
    if (urlProjects.length > 0) {
      return urlProjects;
    }
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(App.PROJECTS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((v): v is string => typeof v === 'string' && v.length > 0);
            if (valid.length > 0) {
              return valid;
            }
          }
        }
      } catch {
        // Ignore storage read failures
      }
    }
    return this.appConfigService.config().projects.map((p) => p.name);
  }

  private saveProjectsToStorage(projects: string[]): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(App.PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage write failures
    }
  }

  private ensureNodeVisible(targetId: number): void {
    // Expand any collapsed ancestors of targetId so auto-scroll finds it
    const index = this.filteredIndex();
    const currentCollapsedNodes = this.collapsedNodeIds();
    let nodesChanged = false;
    const nextCollapsedNodes = new Set(currentCollapsedNodes);

    const visited = new Set<number>([targetId]);
    const queue = [...(index.sameBoardParentMap.get(targetId) ?? [])];
    while (queue.length > 0) {
      const parentId = queue.shift()!;
      if (visited.has(parentId)) {
        continue;
      }
      visited.add(parentId);
      if (nextCollapsedNodes.delete(parentId)) {
        nodesChanged = true;
      }
      for (const grandParent of index.sameBoardParentMap.get(parentId) ?? []) {
        if (!visited.has(grandParent)) {
          queue.push(grandParent);
        }
      }
    }
    if (nodesChanged) {
      this.collapsedNodeIds.set(nextCollapsedNodes);
    }

    // Also uncollapse any collapsed lanes if the target isn't currently rendered
    if (this.collapsedLaneIds().size > 0) {
      const isRendered = this.layout().nodes.some((n) => n.item.id === targetId);
      if (!isRendered) {
        this.collapsedLaneIds.set(new Set());
      }
    }
  }
}
