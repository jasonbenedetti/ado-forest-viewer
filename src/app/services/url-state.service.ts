import { Injectable } from '@angular/core';
import {
  DatasetId,
  DEFAULT_FILTER_STATE,
  ForestFilterState,
  ForestViewMode,
  HealthFlag,
  WorkItemType,
} from '@models/work-item.model';

export interface UrlForestState {
  viewMode: ForestViewMode | null;
  dataset: DatasetId;
  selectedItemId: number | null;
  selectedProjects: string[];
  filters: ForestFilterState;
}

const VALID_HEALTH_FLAGS = new Set<HealthFlag>([
  'missing-ac',
  'orphan',
  'blocked',
  'skipped-tier',
  'no-children',
]);
const VALID_TYPES = new Set<WorkItemType>(['Epic', 'Feature', 'Story']);

@Injectable({ providedIn: 'root' })
export class UrlStateService {
  readFromUrl(): UrlForestState {
    if (typeof window === 'undefined' || !window.location) {
      return {
        viewMode: null,
        dataset: 'sample',
        selectedItemId: null,
        selectedProjects: [],
        filters: { ...DEFAULT_FILTER_STATE },
      };
    }

    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const viewMode: ForestViewMode | null =
      viewParam === 'graph' || viewParam === 'list' ? viewParam : null;

    const datasetParam = params.get('dataset');
    const dataset: DatasetId =
      datasetParam === 'scale' || datasetParam === 'live' ? datasetParam : 'sample';

    const selectedProjects = (params.get('projects') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const itemParam = params.get('item');
    const parsedItem = itemParam ? Number.parseInt(itemParam, 10) : Number.NaN;
    const selectedItemId = Number.isFinite(parsedItem) ? parsedItem : null;

    const areaPaths = (params.get('areas') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const workItemTypes = (params.get('types') ?? '')
      .split(',')
      .map((s) => s.trim() as WorkItemType)
      .filter((t) => VALID_TYPES.has(t));

    const healthFilters = (params.get('health') ?? '')
      .split(',')
      .map((s) => s.trim() as HealthFlag)
      .filter((f) => VALID_HEALTH_FLAGS.has(f));

    return {
      viewMode,
      dataset,
      selectedItemId,
      selectedProjects,
      filters: {
        search: params.get('q') ?? '',
        hideClosed: params.get('hideClosed') === '1',
        areaPaths,
        workItemTypes,
        healthFilters,
        dependenciesOnly: params.get('depsOnly') === '1',
        stakeholderMode: params.get('stakeholder') === '1',
      },
    };
  }

  writeToUrl(state: {
    viewMode: ForestViewMode;
    dataset: DatasetId;
    selectedItemId: number | null;
    selectedProjects?: string[];
    filters: ForestFilterState;
  }): void {
    if (typeof window === 'undefined' || !window.history?.replaceState) {
      return;
    }

    const params = new URLSearchParams();
    params.set('view', state.viewMode);

    if (state.dataset !== 'sample') {
      params.set('dataset', state.dataset);
    }
    if (state.dataset === 'live' && state.selectedProjects && state.selectedProjects.length > 0) {
      params.set('projects', state.selectedProjects.join(','));
    }
    if (state.selectedItemId !== null) {
      params.set('item', String(state.selectedItemId));
    }
    if (state.filters.search.trim()) {
      params.set('q', state.filters.search.trim());
    }
    if (state.filters.hideClosed) {
      params.set('hideClosed', '1');
    }
    if (state.filters.dependenciesOnly) {
      params.set('depsOnly', '1');
    }
    if (state.filters.stakeholderMode) {
      params.set('stakeholder', '1');
    }
    if (state.filters.areaPaths.length > 0) {
      params.set('areas', state.filters.areaPaths.join(','));
    }
    if (state.filters.workItemTypes.length > 0) {
      params.set('types', state.filters.workItemTypes.join(','));
    }
    if (state.filters.healthFilters.length > 0) {
      params.set('health', state.filters.healthFilters.join(','));
    }

    const queryString = params.toString();
    const nextUrl = `${window.location.pathname}${queryString ? '?' + queryString : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }
}
