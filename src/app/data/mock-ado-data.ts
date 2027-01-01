import { AdoWorkItem } from '../models/work-item.model';

/**
 * Baseline prototype dataset matching ADO REST API v7.1 work item + $expand=relations structure:
 * - Board A (Core-Commerce\Payments-Platform): 1 Epic -> 2 Features -> 5 Stories
 * - Board B (Platform-Identity\Auth-Core): 1 Epic -> 1 Feature -> 1 Story
 * - 1 Cross-Board Dependency: Story #1032 (Blocked) on Board A depends on Story #2031 (At Risk) on Board B
 */
export const MOCK_ADO_WORK_ITEMS: AdoWorkItem[] = [
  // =========================================================================
  // Board A: Core-Commerce\Payments-Platform
  // =========================================================================
  {
    id: 1010,
    type: 'Epic',
    title: 'Unified Instant Settlement v2',
    state: 'In Progress',
    owner: 'Marcus Reid',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 14',
    tags: ['Q4-Commit', 'Settlement'],
    description:
      'Delivers sub-minute merchant settlement with automated ledger reconciliation and configurable payout guardrails.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1020 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1021 },
    ],
  },
  {
    id: 1020,
    type: 'Feature',
    title: 'Real-Time Ledger Reconciliation',
    state: 'In Progress',
    owner: 'Priya Nair',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 14',
    tags: ['Ledger', 'Backend'],
    description:
      'Ingests clearing webhooks, validates merchant payout scopes, and raises variance alerts within 60 seconds.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1010 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1031 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1032 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1033 },
    ],
  },
  {
    id: 1021,
    type: 'Feature',
    title: 'Merchant Payout Controls',
    state: 'Active',
    owner: 'Daniel Brooks',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 15',
    tags: ['Controls', 'Compliance'],
    description:
      'Allows operations teams to set per-merchant payout velocity thresholds and export daily audit trails.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1010 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1034 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 1035 },
    ],
  },
  {
    id: 1031,
    type: 'Story',
    title: 'Ingest settlement webhook events',
    state: 'Resolved',
    owner: 'Liam O\'Connor',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 14',
    tags: ['Webhooks', 'API'],
    description:
      'Idempotent webhook consumer for clearing-house settlement confirmations with dead-letter retry.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1020 },
    ],
  },
  {
    id: 1032,
    type: 'Story',
    title: 'Verify merchant OAuth scope for instant payouts',
    state: 'Blocked',
    owner: 'Priya Nair',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 14',
    tags: ['Auth', 'Cross-Team'],
    description:
      'Enforces the v2 merchant-payouts.write token claim before releasing instant settlement instructions. Blocked pending Identity team claim rollout.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1020 },
      {
        rel: 'System.LinkTypes.Dependency-Reverse',
        targetId: 2031,
        comment: 'Requires merchant-payouts.write claim published by Platform-Identity before integration tests can pass.',
      },
    ],
  },
  {
    id: 1033,
    type: 'Story',
    title: 'Emit reconciliation variance alerts',
    state: 'In Progress',
    owner: 'Chloe Martin',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 14',
    tags: ['Observability'],
    description:
      'Publishes structured alerts when settled ledger totals diverge from clearing batch summaries.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1020 },
    ],
  },
  {
    id: 1034,
    type: 'Story',
    title: 'Configure payout threshold rules',
    state: 'Active',
    owner: 'Daniel Brooks',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 15',
    tags: ['Rules-Engine'],
    description:
      'Supports per-tier daily payout caps with dual-approval override workflow.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1021 },
    ],
  },
  {
    id: 1035,
    type: 'Story',
    title: 'Export daily settlement audit CSV',
    state: 'New',
    owner: 'Samira Al-Mansoor',
    areaPath: 'Core-Commerce\\Payments-Platform',
    teamProject: 'Core-Commerce',
    iterationPath: 'Core-Commerce\\FY26-Q4\\Sprint 15',
    tags: ['Reporting', 'Audit'],
    description:
      'Generates signed daily settlement reconciliation CSV extracts for Finance sign-off.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 1021 },
    ],
  },

  // =========================================================================
  // Board B: Platform-Identity\Auth-Core
  // =========================================================================
  {
    id: 2010,
    type: 'Epic',
    title: 'Delegated OAuth & Scoped Tokens',
    state: 'Active',
    owner: 'Tomás Alvarez',
    areaPath: 'Platform-Identity\\Auth-Core',
    teamProject: 'Platform-Identity',
    iterationPath: 'Platform-Identity\\FY26-Q4\\Sprint 14',
    tags: ['Board B', 'Entra-ID', 'Security'],
    description:
      'Introduces fine-grained delegated scopes across internal platform APIs.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 2020 },
    ],
  },
  {
    id: 2020,
    type: 'Feature',
    title: 'Fine-Grained Merchant API Scopes',
    state: 'In Progress',
    owner: 'Elena Rostova',
    areaPath: 'Platform-Identity\\Auth-Core',
    teamProject: 'Platform-Identity',
    iterationPath: 'Platform-Identity\\FY26-Q4\\Sprint 14',
    tags: ['OAuth', 'Scopes'],
    description:
      'Extends token issuance pipeline to emit domain-specific write scopes for high-value merchant operations.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 2010 },
      { rel: 'System.LinkTypes.Hierarchy-Forward', targetId: 2031 },
    ],
  },
  {
    id: 2031,
    type: 'Story',
    title: 'Publish v2 merchant-payouts.write token claim',
    state: 'At Risk',
    owner: 'Elena Rostova',
    areaPath: 'Platform-Identity\\Auth-Core',
    teamProject: 'Platform-Identity',
    iterationPath: 'Platform-Identity\\FY26-Q4\\Sprint 14',
    tags: ['Token-Claims', 'Critical-Path'],
    description:
      'Adds the merchant-payouts.write claim to delegated access tokens. Currently At Risk due to key-rotation regression in staging.',
    relations: [
      { rel: 'System.LinkTypes.Hierarchy-Reverse', targetId: 2020 },
      {
        rel: 'System.LinkTypes.Dependency-Forward',
        targetId: 1032,
        comment: 'Predecessor for Payments Platform story #1032.',
      },
    ],
  },
];
