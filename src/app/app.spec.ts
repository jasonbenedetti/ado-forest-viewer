import { TestBed } from '@angular/core/testing';
import { MOCK_ADO_WORK_ITEMS } from '@data/mock-ado-data';
import { SCALE_ADO_WORK_ITEMS } from '@data/scale-ado-data';
import { DEFAULT_FILTER_STATE } from '@models/work-item.model';
import { ForestGraphService } from '@services/forest-graph.service';
import { ForestLayoutService } from '@services/forest-layout.service';
import { App } from './app';

describe('ADO Work Item Forest Visualizer', () => {
  beforeEach(async () => {
    window.history.replaceState(null, '', '/');
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app and render default sample swimlanes in graph view', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.onViewModeChange('graph');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('ADO Work Item Forest');
    const swimlanes = compiled.querySelectorAll('.swimlane');
    expect(swimlanes.length).toBe(3);
    expect(compiled.textContent).toContain('Platform');
    expect(compiled.textContent).toContain('CoreDelivery');
    expect(compiled.textContent).toContain('DataInsights');
  });

  it('should render mobile tree list view with cross-board links and support collapsing sections', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.onViewModeChange('list');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('.lane-section').length).toBe(3);
    expect(compiled.querySelectorAll('.tree-card').length).toBe(24);
    expect(compiled.querySelectorAll('.dep-chip').length).toBeGreaterThanOrEqual(4);

    // Collapse Epic #4364 (Cost & Budget Modeller Core -> 3 Features + 7 Stories = 10 hidden)
    const epicCollapseBtn = compiled.querySelector(
      '.tree-card button[aria-label="Minimise Cost & Budget Modeller Core"]'
    ) as HTMLButtonElement | null;
    expect(epicCollapseBtn).not.toBeNull();
    epicCollapseBtn!.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.tree-card').length).toBe(14);
    expect(compiled.textContent).toContain('+10 hidden');
  });

  it('should support collapsing parent subtrees directly in graph view', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.onViewModeChange('graph');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('.node-card').length).toBe(24);

    app.onToggleNodeCollapse(4364);
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.node-card').length).toBe(14);
    expect(compiled.textContent).toContain('+10');
  });

  it('should compute 11 visible nodes across Epic -> Feature -> Story tiers on baseline mock data', () => {
    const layoutService = TestBed.inject(ForestLayoutService);

    const fullLayout = layoutService.computeLayout(MOCK_ADO_WORK_ITEMS, {});
    expect(fullLayout.swimlanes.length).toBe(2);
    expect(fullLayout.nodes.length).toBe(11);
    expect(fullLayout.tiers.map((t) => t.type)).toEqual(['Epic', 'Feature', 'Story']);
    expect(fullLayout.dependencyEdgeIds.size).toBe(1);
    expect(fullLayout.dependencyNodeIds.has(1032)).toBe(true);
    expect(fullLayout.dependencyNodeIds.has(2031)).toBe(true);

    // Compacting Dependencies Only mode should keep only the 2 dependency-connected nodes
    const compactedDepsLayout = layoutService.computeLayout(MOCK_ADO_WORK_ITEMS, {
      dependenciesOnly: true,
    });
    expect(compactedDepsLayout.nodes.length).toBe(2);
    expect(compactedDepsLayout.dependencyEdgeIds.size).toBe(1);
  });

  it('should handle the scale dataset with dynamic non-clipping gutter and health filters', () => {
    const graphService = TestBed.inject(ForestGraphService);
    const layoutService = TestBed.inject(ForestLayoutService);

    expect(SCALE_ADO_WORK_ITEMS.length).toBeGreaterThanOrEqual(120);
    const index = graphService.buildIndex(SCALE_ADO_WORK_ITEMS);
    const layout = layoutService.computeLayout(SCALE_ADO_WORK_ITEMS, {
      availableWidth: 1440,
    }, index);

    expect(layout.swimlanes.length).toBe(4);
    expect(layout.nodes.length).toBe(SCALE_ADO_WORK_ITEMS.length);
    expect(layout.dependencyEdgeIds.size).toBeGreaterThanOrEqual(12);
    // Canvas width expands dynamically beyond the swimlane right edge for same-tier arcs
    const maxLaneRight = Math.max(...layout.swimlanes.map((s) => s.x + s.width));
    expect(layout.canvasWidth).toBeGreaterThan(maxLaneRight + 200);

    // Missing AC pruning filter
    const missingAcItems = graphService.filterItems(
      SCALE_ADO_WORK_ITEMS,
      { ...DEFAULT_FILTER_STATE, healthFilters: ['missing-ac'] },
      index
    );
    expect(missingAcItems.length).toBeGreaterThan(0);
    expect(missingAcItems.every((i) => i.type === 'Story')).toBe(true);

    // Hide Closed filter
    const activeOnly = graphService.filterItems(
      SCALE_ADO_WORK_ITEMS,
      { ...DEFAULT_FILTER_STATE, hideClosed: true },
      index
    );
    expect(activeOnly.length).toBeLessThan(SCALE_ADO_WORK_ITEMS.length);
  });

  it('should open the inspector drawer when a real ADO node is selected and support stakeholder mode', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.onViewModeChange('graph');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.inspector-drawer')).toBeNull();

    app.onSelectNode(7533);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const drawer = compiled.querySelector('.inspector-drawer');
    expect(drawer).not.toBeNull();
    expect(drawer?.textContent).toContain('#7533');
    expect(drawer?.textContent).toContain('Raise Contract Extension Request');
    expect(drawer?.textContent).toContain('Description');
    expect(drawer?.textContent).toContain('Acceptance Criteria');
    expect(drawer?.textContent).toContain('#7325');

    const adoLink = drawer?.querySelector('a.ado-link-pill') as HTMLAnchorElement | null;
    expect(adoLink).not.toBeNull();
    expect(adoLink?.getAttribute('target')).toBe('_blank');
    expect(adoLink?.getAttribute('href')).toBe(
      'https://dev.azure.com/example-org/Platform/_workitems/edit/7533'
    );

    // Toggle Stakeholder Mode: hides technical #IDs on cards
    app.onFiltersChange({ ...app.filters(), stakeholderMode: true });
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.node-card .node-id').length).toBe(0);
  });

  it('should support tier-depth collapsing (Epics | Features | All) and clean single-Epic expansion', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.onViewModeChange('graph');
    fixture.detectChanges();

    // Switch to 'epic' depth: shows only Epics, collapsing their Feature/Story subtrees
    app.onSetCollapseDepth('epic');
    fixture.detectChanges();
    expect(app.activeDepth()).toBe('epic');
    const collapsedCount = app.layout().nodes.length;
    expect(collapsedCount).toBeLessThan(24);

    // Expanding Epic #4364 immediately reveals its full subtree (10 descendants)
    app.onToggleNodeCollapse(4364);
    fixture.detectChanges();
    expect(app.layout().nodes.length).toBe(collapsedCount + 10);
    expect(app.activeDepth()).toBe('custom');

    // Switching back to 'all' expands everything
    app.onSetCollapseDepth('all');
    fixture.detectChanges();
    expect(app.layout().nodes.length).toBe(24);
    expect(app.activeDepth()).toBe('all');
  });

  it('should compute accurate tier totals and per-tier orphan counts and filter on click', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();
    app.onDatasetChange('scale');
    app.onViewModeChange('graph');
    fixture.detectChanges();

    const summary = app.summaryMetrics();
    expect(summary.totalItems).toBe(SCALE_ADO_WORK_ITEMS.length);
    const tierMap = new Map(summary.tiers.map((t) => [t.type, t]));
    expect(tierMap.get('Epic')?.total).toBe(11);
    expect(tierMap.get('Feature')?.total).toBe(24);
    expect(tierMap.get('Story')?.total).toBe(89);

    // Scale dataset has 2 orphan Features and 3 orphan Stories = 5 total orphans (Epics are valid roots)
    expect(summary.totalOrphans).toBe(5);
    expect(tierMap.get('Epic')?.orphanCount).toBe(0);
    expect(tierMap.get('Feature')?.orphanCount).toBe(2);
    expect(tierMap.get('Story')?.orphanCount).toBe(3);

    // One-click filter to Orphan Features -> shows exactly 2 Feature nodes
    app.onFiltersChange({
      ...app.filters(),
      workItemTypes: ['Feature'],
      healthFilters: ['orphan'],
    });
    fixture.detectChanges();
    expect(app.layout().nodes.length).toBe(2);
    expect(app.layout().nodes.every((n) => n.item.type === 'Feature')).toBe(true);
    // Summary still reflects the broader team/search scope so user can switch between orphan tiers
    expect(app.summaryMetrics().totalOrphans).toBe(5);
  });

  it('should flag skipped-tier parents (e.g. Story #7533 -> Epic #7324) and empty container parents', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    const flags7533 = app.fullIndex().healthFlagsById.get(7533) ?? [];
    expect(flags7533).toContain('skipped-tier');
    expect(app.summaryMetrics().skippedTierCount).toBeGreaterThanOrEqual(1);

    // Filtering by skipped-tier surfaces #7533 directly
    app.onFiltersChange({ ...app.filters(), healthFilters: ['skipped-tier'] });
    fixture.detectChanges();
    expect(app.layout().nodes.some((n) => n.item.id === 7533)).toBe(true);

    // Empty parents (Epics/Features with 0 children) are flagged as no-children
    expect(app.summaryMetrics().noChildrenCount).toBeGreaterThanOrEqual(1);
    app.onFiltersChange({ ...app.filters(), healthFilters: ['no-children'] });
    fixture.detectChanges();
    expect(app.layout().nodes.length).toBeGreaterThanOrEqual(1);
    expect(app.layout().nodes.every((n) => n.item.type !== 'Story')).toBe(true);
  });
});
