import { inject, Injectable } from '@angular/core';
import {
  AdoRelation,
  AdoRelationType,
  AdoWorkItem,
  WorkItemType,
} from '@models/work-item.model';
import { AdoAuthService } from '@services/ado-auth.service';
import { AppConfigService } from '@services/app-config.service';

export interface AdoRemoteProject {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
}

interface AdoWiqlResponse {
  workItems?: Array<{ id: number }>;
}

interface AdoBatchResponse {
  value?: RawAdoWorkItem[];
}

interface RawAdoWorkItem {
  id: number;
  fields: Record<string, unknown>;
  relations?: Array<{
    rel: string;
    url: string;
    attributes?: { comment?: string };
  }>;
}

const SUPPORTED_RELATIONS = new Set<AdoRelationType>([
  'System.LinkTypes.Hierarchy-Forward',
  'System.LinkTypes.Hierarchy-Reverse',
  'System.LinkTypes.Dependency-Forward',
  'System.LinkTypes.Dependency-Reverse',
  'System.LinkTypes.Related',
]);

const WORK_ITEM_URL_ID_REGEX = /\/workItems\/(\d+)$/i;
const MAX_PORTFOLIO_PER_PROJECT = 1000;
const MAX_STORIES_PER_PROJECT = 1000;
const BATCH_SIZE = 200;

@Injectable({ providedIn: 'root' })
export class AdoApiService {
  private readonly appConfigService = inject(AppConfigService);
  private readonly authService = inject(AdoAuthService);

  async listProjects(): Promise<AdoRemoteProject[]> {
    const token = await this.authService.getAccessToken();
    const orgUrl = this.appConfigService.config().orgUrl.replace(/\/+$/, '');
    const url = `${orgUrl}/_apis/projects?stateFilter=wellFormed&$top=200&api-version=7.1`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to list ADO projects (${res.status} ${res.statusText}).`);
    }

    const data = (await res.json()) as { value?: AdoRemoteProject[] };
    return (data.value ?? []).sort((a, b) => a.name.localeCompare(b.name));
  }

  async fetchWorkItemsForProjects(projectNames: readonly string[]): Promise<AdoWorkItem[]> {
    if (projectNames.length === 0) {
      return [];
    }

    const token = await this.authService.getAccessToken();
    const config = this.appConfigService.config();
    const orgUrl = config.orgUrl.replace(/\/+$/, '');

    // 1. Run WIQL across all selected projects in parallel
    const idSets = await Promise.all(
      projectNames.map((projectName) => this.queryProjectWorkItemIds(orgUrl, projectName, token))
    );

    const primaryIds = new Set<number>();
    for (const ids of idSets) {
      for (const id of ids) {
        primaryIds.add(id);
      }
    }

    if (primaryIds.size === 0) {
      return [];
    }

    // 2. Fetch full work items + relations in batches of 200
    const primaryRaw = await this.fetchWorkItemBatches(orgUrl, Array.from(primaryIds), token);

    // 3. Follow 1 hop of linked cross-board targets so cross-board dependencies resolve completely
    const linkedIds = new Set<number>();
    for (const raw of primaryRaw) {
      for (const rel of raw.relations ?? []) {
        if (!SUPPORTED_RELATIONS.has(rel.rel as AdoRelationType)) {
          continue;
        }
        const targetId = this.extractWorkItemId(rel.url);
        if (targetId !== null && !primaryIds.has(targetId)) {
          linkedIds.add(targetId);
        }
      }
    }

    const linkedRaw =
      linkedIds.size > 0
        ? await this.fetchWorkItemBatches(orgUrl, Array.from(linkedIds), token)
        : [];

    const allMapped = [...primaryRaw, ...linkedRaw]
      .map((raw) => this.mapWorkItem(raw))
      .filter((item): item is AdoWorkItem => item !== null);

    // Deduplicate by ID
    const byId = new Map<number, AdoWorkItem>();
    for (const item of allMapped) {
      byId.set(item.id, item);
    }

    return Array.from(byId.values());
  }

  private async queryProjectWorkItemIds(
    orgUrl: string,
    projectName: string,
    token: string
  ): Promise<number[]> {
    const projectConfig = this.appConfigService
      .config()
      .projects.find((p) => p.name.toLowerCase() === projectName.toLowerCase());

    const encodedProject = encodeURIComponent(projectName);

    // Use saved query ID if configured for this project
    if (projectConfig?.queryId) {
      const savedUrl = `${orgUrl}/${encodedProject}/_apis/wit/wiql/${encodeURIComponent(projectConfig.queryId)}?$top=${MAX_STORIES_PER_PROJECT}&api-version=7.1`;
      const savedRes = await fetch(savedUrl, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!savedRes.ok) {
        throw new Error(
          `Saved query failed for "${projectName}" (${savedRes.status} ${savedRes.statusText}).`
        );
      }
      const savedData = (await savedRes.json()) as AdoWiqlResponse;
      return (savedData.workItems ?? []).map((w) => w.id);
    }

    const areaClause =
      projectConfig?.areaPaths && projectConfig.areaPaths.length > 0
        ? ` AND (${projectConfig.areaPaths
            .map((a) => `[System.AreaPath] UNDER '${a.replace(/'/g, "''")}'`)
            .join(' OR ')})`
        : '';

    // Query portfolio tiers (Epics & Features) separately from story-level items so rarely-edited
    // Epics/Features are never pushed out by high-churn Stories when a project has >500 items.
    const portfolioWiql = `
      SELECT [System.Id]
      FROM WorkItems
      WHERE [System.TeamProject] = @project
        AND [System.WorkItemType] IN ('Epic', 'Feature')
        AND [System.State] <> 'Removed'${areaClause}
      ORDER BY [System.ChangedDate] DESC
    `;

    const storiesWiql = `
      SELECT [System.Id]
      FROM WorkItems
      WHERE [System.TeamProject] = @project
        AND [System.WorkItemType] IN ('User Story', 'Bug', 'Spike', 'Issue', 'Product Backlog Item')
        AND [System.State] <> 'Removed'${areaClause}
      ORDER BY [System.ChangedDate] DESC
    `;

    const [portfolioIds, storyIds] = await Promise.all([
      this.runWiql(orgUrl, encodedProject, projectName, portfolioWiql, MAX_PORTFOLIO_PER_PROJECT, token),
      this.runWiql(orgUrl, encodedProject, projectName, storiesWiql, MAX_STORIES_PER_PROJECT, token),
    ]);

    return Array.from(new Set([...portfolioIds, ...storyIds]));
  }

  private async runWiql(
    orgUrl: string,
    encodedProject: string,
    projectName: string,
    wiql: string,
    top: number,
    token: string
  ): Promise<number[]> {
    const url = `${orgUrl}/${encodedProject}/_apis/wit/wiql?$top=${top}&api-version=7.1`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query: wiql }),
    });

    if (!res.ok) {
      throw new Error(
        `WIQL query failed for "${projectName}" (${res.status} ${res.statusText}).`
      );
    }

    const data = (await res.json()) as AdoWiqlResponse;
    return (data.workItems ?? []).map((w) => w.id);
  }

  private async fetchWorkItemBatches(
    orgUrl: string,
    ids: number[],
    token: string
  ): Promise<RawAdoWorkItem[]> {
    const results: RawAdoWorkItem[] = [];

    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const chunk = ids.slice(i, i + BATCH_SIZE);
      const url = `${orgUrl}/_apis/wit/workitemsbatch?api-version=7.1`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ids: chunk,
          $expand: 'Relations',
          errorPolicy: 'Omit',
        }),
      });

      if (!res.ok) {
        throw new Error(
          `Work items batch fetch failed (${res.status} ${res.statusText}).`
        );
      }

      const data = (await res.json()) as AdoBatchResponse;
      results.push(...(data.value ?? []));
    }

    return results;
  }

  private mapWorkItem(raw: RawAdoWorkItem): AdoWorkItem | null {
    const fields = raw.fields ?? {};
    const rawType = this.asString(fields['System.WorkItemType']);
    const mappedType = this.mapWorkItemType(rawType);
    if (!mappedType) {
      return null;
    }

    const assignedTo = fields['System.AssignedTo'] as
      | { displayName?: string; uniqueName?: string }
      | string
      | undefined;
    const owner =
      typeof assignedTo === 'string'
        ? assignedTo
        : assignedTo?.displayName || assignedTo?.uniqueName || 'Unassigned';

    const rawTags = this.asString(fields['System.Tags']);
    const tags = rawTags
      ? rawTags
          .split(';')
          .map((t) => t.trim())
          .filter((t) => t.length > 0)
      : [];

    const relations: AdoRelation[] = [];
    for (const rel of raw.relations ?? []) {
      if (!SUPPORTED_RELATIONS.has(rel.rel as AdoRelationType)) {
        continue;
      }
      const targetId = this.extractWorkItemId(rel.url);
      if (targetId === null) {
        continue;
      }
      relations.push({
        rel: rel.rel as AdoRelationType,
        targetId,
        comment: rel.attributes?.comment,
      });
    }

    return {
      id: raw.id,
      type: mappedType,
      adoWorkItemType: rawType || undefined,
      title: this.asString(fields['System.Title']) || `Work Item #${raw.id}`,
      state: this.asString(fields['System.State']) || 'New',
      owner,
      areaPath: this.asString(fields['System.AreaPath']),
      teamProject: this.asString(fields['System.TeamProject']),
      iterationPath: this.asString(fields['System.IterationPath']),
      tags,
      description: this.asString(fields['System.Description']),
      acceptanceCriteria: this.asString(fields['Microsoft.VSTS.Common.AcceptanceCriteria']),
      relations,
    };
  }

  private mapWorkItemType(rawType: string): WorkItemType | null {
    const lower = rawType.trim().toLowerCase();
    if (lower === 'epic') {
      return 'Epic';
    }
    if (lower === 'feature') {
      return 'Feature';
    }
    if (
      lower === 'user story' ||
      lower === 'story' ||
      lower === 'bug' ||
      lower === 'spike' ||
      lower === 'issue' ||
      lower === 'product backlog item'
    ) {
      return 'Story';
    }
    // Skip Tasks / Test Cases so the forest stays at Epic -> Feature -> Story level
    return null;
  }

  private extractWorkItemId(url: string): number | null {
    const match = WORK_ITEM_URL_ID_REGEX.exec(url);
    if (!match) {
      return null;
    }
    const parsed = Number.parseInt(match[1], 10);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private asString(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }
}
