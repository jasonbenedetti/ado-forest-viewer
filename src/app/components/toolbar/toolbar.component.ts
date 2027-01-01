import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  DatasetId,
  ForestFilterState,
  ForestSummaryMetrics,
  ForestViewMode,
  HealthFlag,
  WORK_ITEM_TYPE_LABELS,
  WorkItemType,
} from '@models/work-item.model';
import { AdoRemoteProject } from '@services/ado-api.service';

export type { ForestViewMode } from '@models/work-item.model';

interface HealthOption {
  readonly flag: HealthFlag;
  readonly label: string;
}

const HEALTH_OPTIONS: readonly HealthOption[] = [
  { flag: 'missing-ac', label: 'Missing AC' },
  { flag: 'orphan', label: 'Orphan' },
  { flag: 'skipped-tier', label: 'Skipped Tier' },
  { flag: 'no-children', label: 'No Children' },
  { flag: 'blocked', label: 'Blocked' },
];

@Component({
  selector: 'app-toolbar',
  imports: [],
  templateUrl: './toolbar.component.html',
  styleUrl: './toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolbarComponent {
  readonly viewMode = input<ForestViewMode>('graph');
  readonly dataset = input<DatasetId>('sample');
  readonly filters = input.required<ForestFilterState>();
  readonly summary = input.required<ForestSummaryMetrics>();
  readonly availableAreaPaths = input<string[]>([]);
  readonly availableProjects = input<AdoRemoteProject[]>([]);
  readonly selectedProjects = input<string[]>([]);
  readonly isEntraConfigured = input<boolean>(false);
  readonly isAuthenticated = input<boolean>(false);
  readonly isLoadingLive = input<boolean>(false);
  readonly userDisplayName = input<string | null>(null);
  readonly totalItems = input<number>(0);
  readonly unfilteredTotal = input<number>(0);
  readonly swimlaneCount = input<number>(0);
  readonly dependencyCount = input<number>(0);
  readonly hasSelection = input<boolean>(false);

  readonly viewModeChange = output<ForestViewMode>();
  readonly datasetChange = output<DatasetId>();
  readonly applyLiveProjects = output<string[]>();
  readonly refreshLive = output<void>();
  readonly signOutLive = output<void>();
  readonly filtersChange = output<ForestFilterState>();
  readonly resetFilters = output<void>();
  readonly clearSelection = output<void>();

  readonly healthOptions = HEALTH_OPTIONS;
  readonly filtersOpen = signal(false);
  readonly summaryOpen = signal(false);
  readonly projectsOpen = signal(false);
  readonly projectSearch = signal('');
  readonly draftProjects = signal<string[]>([]);

  private readonly filterAnchor = viewChild<ElementRef<HTMLElement>>('filterAnchor');
  private readonly summaryAnchor = viewChild<ElementRef<HTMLElement>>('summaryAnchor');
  private readonly projectsAnchor = viewChild<ElementRef<HTMLElement>>('projectsAnchor');

  readonly filteredRemoteProjects = computed(() => {
    const q = this.projectSearch().trim().toLowerCase();
    const all = this.availableProjects();
    if (!q) {
      return all;
    }
    return all.filter((p) => p.name.toLowerCase().includes(q));
  });

  readonly isFiltered = computed(
    () => this.unfilteredTotal() > 0 && this.totalItems() !== this.unfilteredTotal(),
  );

  readonly activeFilterCount = computed(() => {
    const f = this.filters();
    return (
      (f.hideClosed ? 1 : 0) +
      f.areaPaths.length +
      f.workItemTypes.length +
      f.healthFilters.length
    );
  });

  readonly visibleSummaryTiers = computed(() => this.summary().tiers);

  readonly hasSummaryFilter = computed(() => {
    const f = this.filters();
    return f.workItemTypes.length > 0 || f.healthFilters.length > 0 || f.dependenciesOnly;
  });

  readonly orphanRows = computed(() =>
    this.summary().tiers.filter((row) => row.type === 'Feature' || row.type === 'Story'),
  );

  getTypePluralLabel(type: WorkItemType): string {
    return `${WORK_ITEM_TYPE_LABELS[type]}s`;
  }

  readonly hasAnyActiveFilter = computed(() => {
    const f = this.filters();
    return (
      this.activeFilterCount() > 0 ||
      f.search.trim().length > 0 ||
      f.dependenciesOnly ||
      f.stakeholderMode
    );
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!target) {
      return;
    }
    if (this.filtersOpen()) {
      const anchor = this.filterAnchor()?.nativeElement;
      if (anchor && !anchor.contains(target)) {
        this.filtersOpen.set(false);
      }
    }
    if (this.summaryOpen()) {
      const anchor = this.summaryAnchor()?.nativeElement;
      if (anchor && !anchor.contains(target)) {
        this.summaryOpen.set(false);
      }
    }
    if (this.projectsOpen()) {
      const anchor = this.projectsAnchor()?.nativeElement;
      if (anchor && !anchor.contains(target)) {
        this.projectsOpen.set(false);
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.filtersOpen()) {
      this.filtersOpen.set(false);
    }
    if (this.summaryOpen()) {
      this.summaryOpen.set(false);
    }
    if (this.projectsOpen()) {
      this.projectsOpen.set(false);
    }
  }

  onSetViewMode(mode: ForestViewMode): void {
    if (this.viewMode() !== mode) {
      this.viewModeChange.emit(mode);
    }
  }

  onSetDataset(next: DatasetId): void {
    if (this.dataset() !== next) {
      this.datasetChange.emit(next);
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.emitFilterPatch({ search: value });
  }

  onClearSearch(): void {
    if (this.filters().search) {
      this.emitFilterPatch({ search: '' });
    }
  }

  onToggleFiltersPopover(): void {
    this.summaryOpen.set(false);
    this.projectsOpen.set(false);
    this.filtersOpen.update((open) => !open);
  }

  onToggleSummaryPopover(): void {
    this.filtersOpen.set(false);
    this.projectsOpen.set(false);
    this.summaryOpen.update((open) => !open);
  }

  onToggleProjectsPopover(): void {
    this.filtersOpen.set(false);
    this.summaryOpen.set(false);
    const nextOpen = !this.projectsOpen();
    if (nextOpen) {
      this.draftProjects.set([...this.selectedProjects()]);
      this.projectSearch.set('');
    }
    this.projectsOpen.set(nextOpen);
  }

  onProjectSearchInput(event: Event): void {
    this.projectSearch.set((event.target as HTMLInputElement).value);
  }

  isDraftProjectSelected(name: string): boolean {
    return this.draftProjects().includes(name);
  }

  onToggleDraftProject(name: string): void {
    const current = this.draftProjects();
    this.draftProjects.set(
      current.includes(name) ? current.filter((p) => p !== name) : [...current, name]
    );
  }

  onSelectAllProjects(): void {
    this.draftProjects.set(this.availableProjects().map((p) => p.name));
  }

  onClearDraftProjects(): void {
    this.draftProjects.set([]);
  }

  onApplyProjects(): void {
    this.projectsOpen.set(false);
    this.applyLiveProjects.emit([...this.draftProjects()]);
  }

  onRefreshLive(): void {
    this.projectsOpen.set(false);
    this.refreshLive.emit();
  }

  onSignOutLive(): void {
    this.projectsOpen.set(false);
    this.signOutLive.emit();
  }

  isTypeSummaryActive(type: WorkItemType): boolean {
    const f = this.filters();
    return f.workItemTypes.length === 1 && f.workItemTypes[0] === type && f.healthFilters.length === 0;
  }

  onFilterByType(type: WorkItemType): void {
    if (this.isTypeSummaryActive(type)) {
      this.emitFilterPatch({ workItemTypes: [], healthFilters: [], dependenciesOnly: false });
      return;
    }
    this.emitFilterPatch({
      workItemTypes: [type],
      healthFilters: [],
      dependenciesOnly: false,
    });
  }

  isOrphanTierActive(type: WorkItemType): boolean {
    const f = this.filters();
    return (
      f.workItemTypes.length === 1 &&
      f.workItemTypes[0] === type &&
      f.healthFilters.length === 1 &&
      f.healthFilters[0] === 'orphan'
    );
  }

  onFilterByOrphanTier(type: WorkItemType): void {
    if (this.isOrphanTierActive(type)) {
      this.emitFilterPatch({ workItemTypes: [], healthFilters: [] });
      return;
    }
    this.emitFilterPatch({
      workItemTypes: [type],
      healthFilters: ['orphan'],
      dependenciesOnly: false,
    });
  }

  isHealthSummaryActive(flag: HealthFlag): boolean {
    const f = this.filters();
    return (
      f.workItemTypes.length === 0 &&
      f.healthFilters.length === 1 &&
      f.healthFilters[0] === flag
    );
  }

  onFilterByHealth(flag: HealthFlag): void {
    if (this.isHealthSummaryActive(flag)) {
      this.emitFilterPatch({ healthFilters: [], workItemTypes: [] });
      return;
    }
    this.emitFilterPatch({
      workItemTypes: [],
      healthFilters: [flag],
      dependenciesOnly: false,
    });
  }

  onClearSummaryFilter(): void {
    this.emitFilterPatch({
      workItemTypes: [],
      healthFilters: [],
      dependenciesOnly: false,
    });
  }

  onToggleHideClosed(): void {
    this.emitFilterPatch({ hideClosed: !this.filters().hideClosed });
  }

  isAreaPathSelected(path: string): boolean {
    return this.filters().areaPaths.includes(path);
  }

  onToggleAreaPath(path: string): void {
    const current = this.filters().areaPaths;
    const next = current.includes(path)
      ? current.filter((p) => p !== path)
      : [...current, path];
    this.emitFilterPatch({ areaPaths: next });
  }

  isHealthFlagSelected(flag: HealthFlag): boolean {
    return this.filters().healthFilters.includes(flag);
  }

  onToggleHealthFlag(flag: HealthFlag): void {
    const current = this.filters().healthFilters;
    const next = current.includes(flag)
      ? current.filter((h) => h !== flag)
      : [...current, flag];
    this.emitFilterPatch({ healthFilters: next });
  }

  onToggleDependenciesOnly(): void {
    this.emitFilterPatch({ dependenciesOnly: !this.filters().dependenciesOnly });
  }

  onToggleStakeholderMode(): void {
    this.emitFilterPatch({ stakeholderMode: !this.filters().stakeholderMode });
  }

  onResetFilters(): void {
    this.resetFilters.emit();
  }

  onClearSelection(): void {
    this.clearSelection.emit();
  }

  private emitFilterPatch(patch: Partial<ForestFilterState>): void {
    this.filtersChange.emit({
      ...this.filters(),
      ...patch,
    });
  }
}
