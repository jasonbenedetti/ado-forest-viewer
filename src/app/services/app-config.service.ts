import { Injectable, signal } from '@angular/core';
import { ADO_FOREST_CONFIG, AdoForestConfig } from '@config/ado.config';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  readonly config = signal<AdoForestConfig>(ADO_FOREST_CONFIG);

  async load(): Promise<void> {
    if (typeof fetch !== 'function' || typeof window === 'undefined') {
      return;
    }

    try {
      const response = await fetch('/app-config.json', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const overrides = (await response.json()) as Partial<AdoForestConfig>;
      this.config.set({
        ...ADO_FOREST_CONFIG,
        ...overrides,
        projects:
          Array.isArray(overrides.projects) && overrides.projects.length > 0
            ? overrides.projects
            : ADO_FOREST_CONFIG.projects,
        closedStates: overrides.closedStates ?? ADO_FOREST_CONFIG.closedStates,
        completedStates: overrides.completedStates ?? ADO_FOREST_CONFIG.completedStates,
        blockedStates: overrides.blockedStates ?? ADO_FOREST_CONFIG.blockedStates,
      });
    } catch {
      // No local /app-config.json present — fall back cleanly to generic defaults
    }
  }
}
