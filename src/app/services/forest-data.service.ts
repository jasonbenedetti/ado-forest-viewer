import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { SAMPLE_ADO_WORK_ITEMS } from '@data/sample-ado-data';
import { SCALE_ADO_WORK_ITEMS } from '@data/scale-ado-data';
import { AdoWorkItem, DatasetId, ResolvedLink } from '@models/work-item.model';
import { ForestGraphService } from '@services/forest-graph.service';

/**
 * Abstraction layer for ADO work item retrieval.
 * Serves either the fictional sample dataset spanning Platform, CoreDelivery,
 * and DataInsights, or the deterministic stress-test dataset (`scale`).
 *
 * Live integration uses ADO REST API v7.1 (`/wit/wiql` -> `/wit/workitemsbatch`
 * with `$expand=relations`) via MSAL Entra ID `vso.work` delegated authentication.
 */
@Injectable({ providedIn: 'root' })
export class ForestDataService {
  private readonly graphService = inject(ForestGraphService);

  getWorkItems(dataset: DatasetId = 'sample'): Observable<AdoWorkItem[]> {
    return of(dataset === 'scale' ? SCALE_ADO_WORK_ITEMS : SAMPLE_ADO_WORK_ITEMS);
  }

  getResolvedLinks(item: AdoWorkItem, allItems: AdoWorkItem[]): ResolvedLink[] {
    return this.graphService.getResolvedLinks(item, allItems);
  }
}
