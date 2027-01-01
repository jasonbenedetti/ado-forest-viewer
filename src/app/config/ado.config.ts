export interface AdoProjectConfig {
  readonly name: string;
  readonly areaPaths?: readonly string[];
  readonly queryId?: string;
}

export interface EntraAuthConfig {
  readonly tenantId: string;
  readonly clientId: string;
  readonly redirectUri?: string;
}

export interface AdoForestConfig {
  readonly orgUrl: string;
  readonly orgName: string;
  readonly projects: readonly AdoProjectConfig[];
  readonly entra?: EntraAuthConfig;
  readonly closedStates: readonly string[];
  readonly completedStates: readonly string[];
  readonly blockedStates: readonly string[];
  /** Delegated Entra ID scope for Azure DevOps REST API v7.1 (Phase 2 MSAL). */
  readonly adoTokenScope: string;
}

export const ADO_FOREST_CONFIG: AdoForestConfig = {
  orgUrl: 'https://dev.azure.com/example-org',
  orgName: 'example-org',
  projects: [
    { name: 'Platform' },
    { name: 'CoreDelivery' },
    { name: 'DataInsights' },
    { name: 'SharedServices' },
  ],
  closedStates: ['Closed', 'Done', 'Removed', 'Resolved'],
  completedStates: ['Closed', 'Done', 'Resolved'],
  blockedStates: ['Blocked', 'At Risk'],
  adoTokenScope: '499b84ac-1321-427f-aa17-267ca6975798/user_impersonation',
};
