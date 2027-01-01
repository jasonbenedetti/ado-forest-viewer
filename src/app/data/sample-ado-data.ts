import type { AdoWorkItem } from '@models/work-item.model';

/**
 * Fictional 24-item sample dataset spanning 3 boards (Platform, CoreDelivery, DataInsights),
 * exercising Epic -> Feature -> Story hierarchy collapse, cross-board dependencies,
 * cross-board skipped-tier parenting, and empty containers.
 */
export const SAMPLE_ADO_WORK_ITEMS: AdoWorkItem[] = [
  // --- Board 3: DataInsights (1 empty Epic to demonstrate no-children pruning) ---
  {
    id: 7600,
    type: 'Epic',
    adoWorkItemType: 'Epic',
    title: 'Executive OKR Analytics & Scorecards',
    state: 'Active',
    owner: 'Sam Okafor',
    areaPath: 'DataInsights',
    teamProject: 'DataInsights',
    iterationPath: 'DataInsights\\Iteration 1',
    tags: ['Analytics', 'OKR'],
    description:
      'Quarterly OKR reporting warehouse and executive dashboard definitions across delivery teams.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Related',
        targetId: 7404,
        comment: 'DataInsights scorecard Epic #7600 consumes OKR schema from Platform Epic #7404',
      },
    ],
  },

  // --- Board 2: CoreDelivery (4 items) ---
  {
    id: 7324,
    type: 'Epic',
    adoWorkItemType: 'Epic',
    title: 'Contractual Change Automation',
    state: 'New',
    owner: 'Elena Rostova',
    areaPath: 'CoreDelivery',
    teamProject: 'CoreDelivery',
    iterationPath: 'CoreDelivery\\Iteration 1',
    tags: ['Automation'],
    description:
      'Streamline contractual change processing across People Operations by reducing manual data entry, email approvals, repetitive letter drafting, and manual hand-offs between systems.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7325,
      },
    ],
  },
  {
    id: 7325,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'Contract Extension Workflow',
    state: 'Active',
    owner: 'Elena Rostova',
    areaPath: 'CoreDelivery',
    teamProject: 'CoreDelivery',
    iterationPath: 'CoreDelivery\\Iteration 1',
    tags: ['Automation', 'Contracts'],
    description:
      'Streamline fixed-term contract extensions from online request and approval through HRIS update, contract letter generation, e-signature confirmation, and document archiving.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7327,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7324,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7331,
      },
      {
        rel: 'System.LinkTypes.Related',
        targetId: 7533,
        comment: 'CoreDelivery workflow consumes request payload raised by Platform story #7533',
      },
    ],
  },
  {
    id: 7327,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Process Contract Extension in HRIS',
    state: 'New',
    owner: 'Elena Rostova',
    areaPath: 'CoreDelivery',
    teamProject: 'CoreDelivery',
    iterationPath: 'CoreDelivery\\Iteration 1',
    tags: ['HRIS'],
    description:
      'Make approved contract extension details available for automated HRIS updates, eliminating manual re-keying.',
    acceptanceCriteria:
      '• The employee and approved contractual change can be identified.\n• The approved new contract end date is written via the HRIS API.\n• Information captured earlier does not require re-entry.\n• Processing exceptions are flagged for follow-up.',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7325,
      },
      {
        rel: 'System.LinkTypes.Dependency-Reverse',
        targetId: 7577,
        comment: 'HRIS integration service depends on shared Platform application infrastructure',
      },
    ],
  },
  {
    id: 7331,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Complete and Record Contract Extension',
    state: 'New',
    owner: 'Elena Rostova',
    areaPath: 'CoreDelivery',
    teamProject: 'CoreDelivery',
    iterationPath: 'CoreDelivery\\Iteration 1',
    tags: ['Contracts'],
    description:
      'Capture employee e-signature confirmation and archive the completed contractual documentation.',
    acceptanceCriteria:
      '• The contractual variation letter can be issued to the employee.\n• Employee confirmation or e-signature is recorded.\n• Final documentation is filed in the document repository.\n• Outstanding actions are surfaced before closing the case.',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7325,
      },
    ],
  },

  // --- Board 1: Platform — Cost & Budget Modeller Core (11 items: 1 Epic, 3 Features, 7 Stories) ---
  {
    id: 4364,
    type: 'Epic',
    adoWorkItemType: 'Epic',
    title: 'Cost & Budget Modeller Core',
    state: 'Active',
    owner: 'Alex Rivera',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 30',
    tags: ['Modeller'],
    description:
      'Modernise the modelling engine, desktop shell, and scenario import workflow while maintaining calculation parity.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4374,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4370,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4326,
      },
    ],
  },
  {
    id: 4326,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'Modeller UX Improvements',
    state: 'New',
    owner: 'Maya Brooks',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 80',
    tags: ['Modeller', 'UX'],
    description: 'Improve desktop ergonomics, keyboard navigation, and seasonal comparison layouts.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4327,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4307,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4364,
      },
    ],
  },
  {
    id: 4370,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'LTS Framework & Runtime Updates',
    state: 'Active',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 80',
    tags: ['Modeller', 'LTS'],
    description:
      'Upgrade the Angular renderer and Electron shell to supported LTS versions and refresh bundled reference datasets.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4212,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4364,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4338,
      },
    ],
  },
  {
    id: 4374,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'Scenario Analysis Enhancements',
    state: 'Active',
    owner: 'Priya Patel',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 80',
    tags: ['Modeller', 'Engine'],
    description:
      'Enhance scenario price overrides, legacy archive imports, and quick-create file shortcuts.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4278,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4364,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4301,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 4349,
      },
    ],
  },
  {
    id: 4212,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Update renderer to Angular 21',
    state: 'New',
    owner: 'Unassigned',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 103',
    tags: ['Modeller'],
    description: 'Upgrade the workspace to Angular 21 standalone components and verify production builds.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4370,
      },
    ],
  },
  {
    id: 4278,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Preserve Price and Unit Overrides in Standard Analysis',
    state: 'New',
    owner: 'Unassigned',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform',
    tags: ['Modeller', 'Calculations'],
    description:
      'When an analyst edits unit prices or quantities on the Cost Results view, recalculating the model must retain those scenario-specific overrides unless an explicit full refresh is triggered.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4374,
      },
    ],
  },
  {
    id: 4301,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Import Legacy Scenario Archives',
    state: 'Ready for testing',
    owner: 'Priya Patel',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 46',
    tags: ['Modeller', 'v2.8.0'],
    description: 'Support lossless import of archived SQLite scenario databases with schema validation.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4374,
      },
    ],
  },
  {
    id: 4307,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Restore Custom Desktop Application Menus',
    state: 'Ready for testing',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 88',
    tags: ['Modeller'],
    description:
      'Add native File, Scenario, and Export menus to the Electron desktop application shell.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4326,
      },
    ],
  },
  {
    id: 4327,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Align Cost Band Screen with Seasonal Periods',
    state: 'New',
    owner: 'Unassigned',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 84',
    tags: ['Modeller', 'UX'],
    description: 'Update the cost band summary view so columns dynamically reflect configured seasonal periods.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4326,
      },
    ],
  },
  {
    id: 4338,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Update Currency Conversion Reference Rates',
    state: 'Ready for release',
    owner: 'Priya Patel',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform',
    tags: ['Modeller'],
    description:
      'Replace static historical FX rates with an updated operational exchange rate feed cached for offline use.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4370,
      },
    ],
  },
  {
    id: 4349,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Add New Scenario Shortcut to File Menu',
    state: 'New',
    owner: 'Unassigned',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform',
    tags: ['Modeller', 'UX'],
    description: 'Provide a direct File menu shortcut for creating a new blank scenario model.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 4374,
      },
    ],
  },

  // --- Board 1: Platform — Tracking & Reporting OKRs (7 items: 1 Epic, 2 Features, 4 Stories) ---
  {
    id: 7404,
    type: 'Epic',
    adoWorkItemType: 'Epic',
    title: 'Tracking & Reporting OKRs',
    state: 'New',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\None',
    tags: ['OKR'],
    description:
      'Deliver a sustainable and scalable solution for creating, tracking, and reviewing quarterly OKRs across teams and departments with both quantitative metrics and qualitative progress updates.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7577,
      },
      {
        rel: 'System.LinkTypes.Related',
        targetId: 7600,
        comment: 'DataInsights scorecard Epic #7600 consumes OKR schema from Platform Epic #7404',
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7405,
      },
    ],
  },
  {
    id: 7405,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'OKR Data Model',
    state: 'New',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\None',
    tags: ['OKR'],
    description: 'Design, build, and document the relational data model for objectives, key results, and check-ins.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7406,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7581,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7404,
      },
    ],
  },
  {
    id: 7577,
    type: 'Feature',
    adoWorkItemType: 'Feature',
    title: 'Application Infrastructure',
    state: 'New',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 1',
    tags: ['OKR', 'Infrastructure'],
    description:
      'Create the core application infrastructure: .NET Web API with Angular front-end, SQL database support, and automated test harness.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7404,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7579,
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Forward',
        targetId: 7578,
      },
      {
        rel: 'System.LinkTypes.Dependency-Forward',
        targetId: 7327,
        comment: 'HRIS integration service depends on shared Platform application infrastructure',
      },
    ],
  },
  {
    id: 7406,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Data Model Design',
    state: 'Ready for development',
    owner: 'Sam Okafor',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 1',
    tags: ['OKR'],
    description: 'Design and document the initial entity-relationship schema for objectives and key results.',
    acceptanceCriteria: '',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7405,
      },
    ],
  },
  {
    id: 7578,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Create skeleton application',
    state: 'Ready for development',
    owner: 'Alex Rivera',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 1',
    tags: ['OKR'],
    description:
      'Create a skeleton application with an ASP.NET REST API backend, Angular front-end, and containerised local deployment.',
    acceptanceCriteria:
      'Application builds, runs both standalone and under the debugger, and deploys cleanly in a local container.',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7577,
      },
    ],
  },
  {
    id: 7579,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Add Testing support',
    state: 'Ready for development',
    owner: 'Maya Brooks',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 1',
    tags: ['OKR'],
    description:
      'Add automated unit test support for backend services and isolated API integration tests that reset database state between runs.',
    acceptanceCriteria: 'Example unit and API tests execute reliably in CI and locally.',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7577,
      },
    ],
  },
  {
    id: 7581,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Build Data Model',
    state: 'Ready for development',
    owner: 'Jordan Chen',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 1',
    tags: ['OKR'],
    description:
      'Create database entities, initial schema migration, and seed minimal reference data for local development.',
    acceptanceCriteria:
      'Database contains all tables from the data model design and seeds minimum test data cleanly.',
    relations: [
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7405,
      },
    ],
  },

  // --- Cross-board skipped-tier Story (parented directly to CoreDelivery Epic #7324, skipping Feature) ---
  {
    id: 7533,
    type: 'Story',
    adoWorkItemType: 'User Story',
    title: 'Raise Contract Extension Request',
    state: 'Ready for development',
    owner: 'Jordan Chen',
    areaPath: 'Platform',
    teamProject: 'Platform',
    iterationPath: 'Platform\\Sprint 2',
    tags: ['Workflows'],
    description:
      'As a Line Manager\nI want to submit a contract extension request through an online form\nSo that contract changes can be reviewed and approved without using emails and Word documents.',
    acceptanceCriteria:
      '• Manager can select an employee.\n• Employee details are automatically populated.\n• Manager can enter the new contract end date.\n• Manager can provide a reason for the extension.\n• Required fields are validated before submission.',
    relations: [
      {
        rel: 'System.LinkTypes.Related',
        targetId: 7325,
        comment: 'CoreDelivery workflow consumes request payload raised by Platform story #7533',
      },
      {
        rel: 'System.LinkTypes.Hierarchy-Reverse',
        targetId: 7324,
      },
    ],
  },
];
