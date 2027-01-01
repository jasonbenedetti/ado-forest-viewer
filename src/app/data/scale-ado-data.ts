import type { AdoRelation, AdoWorkItem, WorkItemType } from '@models/work-item.model';

interface StorySeed {
  title: string;
  state: string;
  owner: string;
  iteration: string;
  tags: string[];
  adoWorkItemType?: 'User Story' | 'Bug' | 'Spike';
  description: string;
  acceptanceCriteria: string;
}

interface FeatureSeed {
  title: string;
  state: string;
  owner: string;
  iteration: string;
  tags: string[];
  description: string;
  acceptanceCriteria?: string;
  stories: StorySeed[];
}

interface EpicSeed {
  title: string;
  state: string;
  owner: string;
  iteration: string;
  tags: string[];
  description: string;
  features: FeatureSeed[];
}

interface BoardLaneSeed {
  baseId: number;
  areaPath: string;
  teamProject: string;
  title: string;
  state: string;
  owner: string;
  iteration: string;
  tags: string[];
  description: string;
  epics: EpicSeed[];
}

const BOARD_LANES: BoardLaneSeed[] = [
  {
    baseId: 10100,
    areaPath: 'Platform',
    teamProject: 'Platform',
    title: 'Cost & Budget Modeller',
    state: 'Active',
    owner: 'Alex Rivera',
    iteration: 'Platform\\PI 2026 Q4',
    tags: ['CBM', 'Nutrition', 'Tier-1'],
    description:
      '<p><strong>Cost & Budget Modeller (CBM)</strong> desktop and web assessment suite used by nutrition analysts globally to model affordable, nutritious diets across seasonal livelihood zones.</p><p>See <a href="https://dev.azure.com/example-org/Platform/_wiki/wikis/CBM">CBM Architecture Wiki</a> for calculation engine specifications.</p>',
    epics: [
      {
        title: 'CBM Linear Programming & Assessment Engine v3',
        state: 'Active',
        owner: 'Alex Rivera',
        iteration: 'Platform\\Sprint 101',
        tags: ['CBM', 'Engine'],
        description:
          '<p>Modernise the diet optimisation solver, seasonal price modelling, and multi-currency conversion pipelines while preserving parity with legacy Delphi outputs.</p>',
        features: [
          {
            title: 'Seasonal Market & Price Override Engine',
            state: 'In Progress',
            owner: 'Priya Patel',
            iteration: 'Platform\\Sprint 102',
            tags: ['CBM', 'Calculations'],
            description:
              '<p>Allow nutritionists to adjust local market prices and portion weights per diet without wiping manual overrides during recalculation.</p>',
            stories: [
              {
                title: 'Preserve manual price overrides during diet recalculation',
                state: 'In Progress',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'Solver'],
                description:
                  '<p>When a user edits unit prices on the <strong>Cost Results</strong> screen, recalculating the linear model must retain those overrides unless the user explicitly clicks <em>Reset from Survey</em>.</p>',
                acceptanceCriteria:
                  '<ul><li>Edited prices persist across recalculation runs.</li><li><strong>Reset from Survey</strong> restores original market survey rates with confirmation prompt.</li><li>Regression suite verifies Delphi parity within ±0.01 currency units.</li></ul>',
              },
              {
                title: 'Fix rounding drift in seasonal kilocalorie weighting',
                state: 'Ready for Testing',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'Regression'],
                adoWorkItemType: 'Bug',
                description:
                  '<p>High-precision decimal truncation causes a 0.4% discrepancy on 4-season weighted annual household totals.</p>',
                acceptanceCriteria:
                  '<ul><li>Use <code>decimal</code> arithmetic throughout annual aggregation.</li><li>All 12 golden reference assessments pass within tolerance.</li></ul>',
              },
              {
                title: 'Sync UN Treasury operational exchange rates API',
                state: 'Ready for Release',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'Currency'],
                description:
                  '<p>Replace static 2016 FX tables with an offline-cacheable snapshot fetched from <a href="https://treasury.un.org/operationalrates/OperationalRates.php">UN Operational Rates of Exchange</a>.</p>',
                acceptanceCriteria:
                  '<ul><li>Rates refresh automatically when online and cache locally for field use.</li><li>Effective date stamp is displayed on exported reports.</li></ul>',
              },
              {
                title: 'Export seasonal affordability charts to SVG and PNG',
                state: 'Closed',
                owner: 'Elena Rostova',
                iteration: 'Platform\\Sprint 101',
                tags: ['CBM', 'Reporting'],
                description: 'Enable high-DPI chart exports for donor briefs and country office nutrition reports.',
                acceptanceCriteria:
                  '<ul><li>Exports render crisp text at 300 DPI.</li><li>Filename defaults to assessment code and ISO date.</li></ul>',
              },
            ],
          },
          {
            title: 'Legacy Assessment Migration & Validation',
            state: 'Active',
            owner: 'Sam Okafor',
            iteration: 'Platform\\Sprint 103',
            tags: ['CBM', 'Migration'],
            description:
              '<p>Import historical SQLite and Delphi <code>.cbm</code> archives with automated schema diagnostics and lossless food-composition mapping.</p>',
            stories: [
              {
                title: 'Validate food composition tables on legacy archive import',
                state: 'Ready for Development',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Import'],
                description: 'Detect missing micronutrient columns before committing imported datasets to the local workspace.',
                acceptanceCriteria:
                  '<ul><li>Invalid rows are listed in a downloadable CSV summary.</li><li>Partial imports are rolled back cleanly on schema failure.</li></ul>',
              },
              {
                title: 'Investigate WASM compilation for offline LP solver',
                state: 'Active',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Performance'],
                adoWorkItemType: 'Spike',
                description:
                  '<p>Benchmark HiGHS compiled to WebAssembly against native .NET solver latency on 500-food market baskets.</p>',
                acceptanceCriteria:
                  '<ul><li>Produce benchmark table comparing cold start and solve times across Windows and macOS.</li><li>Document memory ceiling recommendations in the architecture wiki.</li></ul>',
              },
              {
                title: 'Bulk convert 2019–2025 country office archives',
                state: 'Blocked',
                owner: 'Elena Rostova',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Migration'],
                description: 'Run batch migration utility against archived regional assessments held in SharePoint.',
                acceptanceCriteria: '',
              },
              {
                title: 'Surface nutrient constraint conflict diagnostics',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'Platform\\Sprint 104',
                tags: ['CBM', 'UX'],
                description: 'When no feasible diet exists, explain which micronutrient threshold caused infeasibility.',
                acceptanceCriteria: '',
              },
            ],
          },
          {
            title: 'Multi-Language Nutrition Glossary Support',
            state: 'New',
            owner: 'Elena Rostova',
            iteration: 'Platform\\Sprint 104',
            tags: ['CBM', 'i18n'],
            description: 'Support English, French, Spanish, and Arabic food item labels and RTL report layouts.',
            stories: [
              {
                title: 'Localise core food group taxonomy into French and Spanish',
                state: 'New',
                owner: 'Elena Rostova',
                iteration: 'Platform\\Sprint 104',
                tags: ['CBM', 'i18n'],
                description: 'Load localised food group names from versioned JSON translation packs.',
                acceptanceCriteria:
                  '<ul><li>Switching language updates navigation, food lists, and PDF headers without restart.</li></ul>',
              },
              {
                title: 'Fix RTL table column alignment in Arabic PDF exports',
                state: 'Ready for Development',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 104',
                tags: ['CBM', 'i18n'],
                adoWorkItemType: 'Bug',
                description: 'Numeric columns invert sign placement when exporting Arabic household summary tables.',
                acceptanceCriteria:
                  '<ul><li>Currency symbols and minus signs remain correctly anchored in RTL mode.</li></ul>',
              },
              {
                title: 'Add language selector to first-run onboarding wizard',
                state: 'Done',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 101',
                tags: ['CBM', 'UX'],
                description: 'Allow field staff to choose preferred UI language on initial desktop launch.',
                acceptanceCriteria:
                  '<ul><li>Selected locale is persisted in user preferences.</li></ul>',
              },
              {
                title: 'Support Unicode food aliases in market survey CSV import',
                state: 'Ready for Testing',
                owner: 'Elena Rostova',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'i18n'],
                description: 'Preserve Arabic, Amharic, and accented French food labels when importing regional market price CSVs.',
                acceptanceCriteria:
                  '<ul><li>UTF-8 BOM and non-BOM CSV files import without mojibake.</li></ul>',
              },
              {
                title: 'Add keyboard shortcut cheatsheet overlay for analysts',
                state: 'New',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 104',
                tags: ['CBM', 'UX'],
                description: 'Provide a <code>?</code> modal listing navigation and solver shortcuts.',
                acceptanceCriteria:
                  '<ul><li>Modal opens via <code>?</code> and closes cleanly with <code>Escape</code>.</li></ul>',
              },
            ],
          },
        ],
      },
      {
        title: 'CBM Desktop Shell & Cloud Synchronisation',
        state: 'Active',
        owner: 'Sam Okafor',
        iteration: 'Platform\\Sprint 102',
        tags: ['CBM', 'Electron', 'Angular'],
        description:
          '<p>Upgrade Electron and Angular LTS runtimes, restore native menus, and ship resumable cloud sync for low-bandwidth country offices.</p>',
        features: [
          {
            title: 'Angular 21 & Electron 35 LTS Upgrade',
            state: 'Active',
            owner: 'Sam Okafor',
            iteration: 'Platform\\Sprint 102',
            tags: ['CBM', 'LTS'],
            description:
              '<p>Maintain security compliance by upgrading the renderer to Angular 21 standalone signals and Electron 35 with strict context isolation.</p>',
            stories: [
              {
                title: 'Upgrade renderer workspace to Angular 21 and zoneless CD',
                state: 'In Progress',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'Angular'],
                description: 'Migrate remaining NgModules to standalone components and enable signal-based change detection.',
                acceptanceCriteria:
                  '<ul><li><code>ng build --configuration production</code> succeeds with zero warnings.</li><li>All Playwright smoke tests pass in Electron harness.</li></ul>',
              },
              {
                title: 'Restore native Electron File and Assessment menus',
                state: 'Ready for Testing',
                owner: 'Sam Okafor',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'Electron'],
                description: 'Provide keyboard-accessible New Assessment, Open, and Export shortcuts in the native menu bar.',
                acceptanceCriteria:
                  '<ul><li>Menu items trigger IPC handlers safely via preload bridge.</li><li>Shortcuts match legacy Delphi muscle memory.</li></ul>',
              },
              {
                title: 'Sign Windows MSIX installer with EV code-signing certificate',
                state: 'Resolved',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 101',
                tags: ['CBM', 'Release'],
                description: 'Eliminate SmartScreen warnings on managed country-office laptops.',
                acceptanceCriteria:
                  '<ul><li>Pipeline signs artifacts via Azure Trusted Signing.</li><li>SmartScreen verification passes on clean Windows 11 VM.</li></ul>',
              },
              {
                title: 'Harden Electron preload IPC channel allowlist',
                state: 'Closed',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 101',
                tags: ['CBM', 'Security'],
                description: 'Restrict renderer IPC invocations to explicitly typed channels and disable nodeIntegration.',
                acceptanceCriteria:
                  '<ul><li>Security audit confirms <code>contextIsolation: true</code> and <code>sandbox: true</code>.</li></ul>',
              },
            ],
          },
          {
            title: 'Offline-First Assessment Cloud Sync',
            state: 'At Risk',
            owner: 'Priya Patel',
            iteration: 'Platform\\Sprint 103',
            tags: ['CBM', 'Sync'],
            description:
              '<p>Synchronise field assessments to Azure Blob Storage when connectivity returns, with deterministic conflict resolution.</p>',
            stories: [
              {
                title: 'Implement chunked resumable upload for assessment bundles',
                state: 'At Risk',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Sync'],
                description: 'Split large SQLite assessment packages into 4 MB blocks with SHA-256 verification.',
                acceptanceCriteria:
                  '<ul><li>Interrupted uploads resume from last committed block after reconnect.</li></ul>',
              },
              {
                title: 'Build side-by-side sync conflict resolution modal',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'Platform\\Sprint 104',
                tags: ['CBM', 'UX'],
                description: 'Let analysts keep local, keep remote, or save a forked copy when concurrent edits occur.',
                acceptanceCriteria: '',
              },
              {
                title: 'Publish anonymised assessment telemetry to Data Lake',
                state: 'Ready for Development',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Analytics'],
                description: 'Emit non-PII cost summary records to the central Analytics & Impact warehouse.',
                acceptanceCriteria:
                  '<ul><li>JSON payload validates against v2.1 impact schema.</li><li>No respondent PII fields are included in outbound payload.</li></ul>',
              },
              {
                title: 'Add offline bandwidth throttling toggle in Sync settings',
                state: 'Active',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 103',
                tags: ['CBM', 'Sync'],
                description: 'Allow country-office analysts on VSAT links to cap background upload speed.',
                acceptanceCriteria:
                  '<ul><li>Bandwidth cap presets (256 KB/s, 1 MB/s, Unlimited) apply immediately without restarting sync.</li></ul>',
              },
              {
                title: 'Display last-synced timestamp badge in workspace footer',
                state: 'Done',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 102',
                tags: ['CBM', 'UX'],
                description: 'Show relative sync freshness and pending queue count in the desktop status bar.',
                acceptanceCriteria:
                  '<ul><li>Badge reflects offline, syncing, and up-to-date states accurately.</li></ul>',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    baseId: 10200,
    areaPath: 'Platform',
    teamProject: 'Platform',
    title: 'Customer Portal & Billing',
    state: 'Active',
    owner: 'Priya Patel',
    iteration: 'Platform\\PI 2026 Q4',
    tags: ['Fundraising', 'Web', 'Tier-1'],
    description:
      '<p>Public supporter self-service portal, recurring Gift Aid management, and emergency appeal checkout platform.</p>',
    epics: [
      {
        title: 'Emergency Appeal Checkout v2',
        state: 'Active',
        owner: 'Priya Patel',
        iteration: 'Platform\\Sprint 102',
        tags: ['Fundraising', 'Payments'],
        description:
          '<p>Reduce checkout drop-off during high-traffic humanitarian appeals through Apple Pay, Google Pay, and streamlined Gift Aid declarations.</p>',
        features: [
          {
            title: 'Express Digital Wallet Payments',
            state: 'In Progress',
            owner: 'Jordan Chen',
            iteration: 'Platform\\Sprint 102',
            tags: ['Payments', 'Checkout'],
            description: 'Integrate Stripe Payment Request API for sub-15-second mobile appeal donations.',
            stories: [
              {
                title: 'Enable Apple Pay and Google Pay on single-donation flow',
                state: 'In Progress',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 102',
                tags: ['Payments', 'Mobile'],
                description:
                  '<p>Render express wallet buttons above the card form when supported by the supporter&rsquo;s browser.</p>',
                acceptanceCriteria:
                  '<ul><li>Payment intent completes with 3DS2 fallback where required.</li><li>Donation receipt email dispatches within 60 seconds.</li></ul>',
              },
              {
                title: 'Handle idempotent webhook retries for burst appeal traffic',
                state: 'Ready for Testing',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['Payments', 'Resilience'],
                description: 'Deduplicate Stripe webhook events using Azure Service Bus message IDs.',
                acceptanceCriteria:
                  '<ul><li>Duplicate webhook deliveries never create duplicate CRM pledges.</li><li>Dead-letter alerts notify on-call channel within 5 minutes.</li></ul>',
              },
              {
                title: 'Fix intermittent double-submit on slow 3G connections',
                state: 'Ready for Release',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 102',
                tags: ['Payments', 'UX'],
                adoWorkItemType: 'Bug',
                description: 'Disable donate CTA immediately on form submit and attach client-generated idempotency key.',
                acceptanceCriteria:
                  '<ul><li>Rapid double-taps trigger exactly one charge attempt.</li></ul>',
              },
              {
                title: 'Load test checkout API at 2,500 concurrent donors',
                state: 'Done',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 101',
                tags: ['Payments', 'Performance'],
                description: 'Execute k6 peak appeal simulation against staging AKS cluster.',
                acceptanceCriteria:
                  '<ul><li>p95 checkout latency remains below 450 ms under 2,500 VUs.</li><li>Zero 5xx responses recorded during 30-minute soak test.</li></ul>',
              },
            ],
          },
          {
            title: 'Streamlined Gift Aid Declaration & HMRC Audit Trail',
            state: 'Active',
            owner: 'Priya Patel',
            iteration: 'Platform\\Sprint 103',
            tags: ['GiftAid', 'Compliance'],
            description:
              '<p>Capture HMRC-compliant Gift Aid declarations inline during checkout and sync audit snapshots to the supporter CRM.</p>',
            stories: [
              {
                title: 'Capture versioned Gift Aid wording snapshot per donation',
                state: 'Ready for Development',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 103',
                tags: ['GiftAid', 'Compliance'],
                description: 'Store immutable declaration wording version and timestamp alongside each supporter record.',
                acceptanceCriteria:
                  '<ul><li>Audit export includes declaration version ID, IP hash, and UTC timestamp.</li></ul>',
              },
              {
                title: 'Validate UK postcode lookup for Gift Aid eligibility',
                state: 'Closed',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 101',
                tags: ['GiftAid', 'Address'],
                description: 'Use Royal Mail PAF autocomplete to reduce returned HMRC claims.',
                acceptanceCriteria:
                  '<ul><li>Postcode lookup resolves within 200 ms and allows manual fallback.</li></ul>',
              },
              {
                title: 'Allow supporters to backdate Gift Aid across past 4 years',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'Platform\\Sprint 104',
                tags: ['GiftAid'],
                description: 'Provide clear opt-in checkbox covering past 4 tax years and future donations.',
                acceptanceCriteria: '',
              },
            ],
          },
          {
            title: 'Appeal Landing Page CMS Blocks',
            state: 'Active',
            owner: 'Alex Rivera',
            iteration: 'Platform\\Sprint 103',
            tags: ['CMS', 'Accessibility'],
            description: 'Reusable WCAG 2.2 AA campaign hero and impact-tier components for rapid emergency launches.',
            stories: [
              {
                title: 'Build accessible donation amount selector pills',
                state: 'Done',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 101',
                tags: ['Accessibility', 'UX'],
                description: 'Radio-group amount selector with dynamic impact copy and keyboard arrow support.',
                acceptanceCriteria:
                  '<ul><li>Passes axe-core WCAG 2.2 AA automated checks with zero violations.</li></ul>',
              },
              {
                title: 'Add dynamic currency fallback for international visitors',
                state: 'New',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 103',
                tags: ['CMS', 'Payments'],
                description: 'Display GBP default with optional USD/EUR informational conversion banner.',
                acceptanceCriteria: '',
              },
              {
                title: 'Spike edge-cached campaign banners on Azure Front Door',
                state: 'Resolved',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 102',
                tags: ['Performance', 'CDN'],
                adoWorkItemType: 'Spike',
                description: 'Evaluate stale-while-revalidate caching headers for rapid appeal traffic surges.',
                acceptanceCriteria:
                  '<ul><li>Cache hit ratio exceeds 92% in staging replay.</li></ul>',
              },
              {
                title: 'Add structured OpenGraph social preview cards for appeals',
                state: 'Closed',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 101',
                tags: ['CMS', 'Fundraising'],
                description: 'Render campaign-specific social share metadata for emergency fundraising pages.',
                acceptanceCriteria:
                  '<ul><li>OG image, title, and description validate against LinkedIn and X card validators.</li></ul>',
              },
              {
                title: 'Support A/B testing of suggested donation tiers via feature flags',
                state: 'Active',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 103',
                tags: ['CMS', 'Experimentation'],
                description: 'Allow fundraising editors to compare default gift arrays using Azure App Configuration.',
                acceptanceCriteria:
                  '<ul><li>Variant assignment persists per browser session and logs conversion events.</li></ul>',
              },
            ],
          },
        ],
      },
      {
        title: 'Customer Self-Service Portal',
        state: 'Active',
        owner: 'Alex Rivera',
        iteration: 'Platform\\Sprint 103',
        tags: ['Supporter', 'CRM'],
        description:
          '<p>Empower regular givers to manage Direct Debits, communication preferences, and annual tax statements without calling Customer Support.</p>',
        features: [
          {
            title: 'Direct Debit Upgrade & Pause Controls',
            state: 'In Progress',
            owner: 'Alex Rivera',
            iteration: 'Platform\\Sprint 103',
            tags: ['DirectDebit', 'SelfService'],
            description: 'Self-service cadence and amount adjustments synchronised with BACS processing windows.',
            stories: [
              {
                title: 'Allow supporters to pause monthly Direct Debit for 1–3 months',
                state: 'In Progress',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 103',
                tags: ['DirectDebit'],
                description: 'Provide a frictionless pause option to improve long-term supporter retention.',
                acceptanceCriteria:
                  '<ul><li>Next collection date updates automatically respecting the 10-working-day BACS lock window.</li><li>Confirmation email states resume date clearly.</li></ul>',
              },
              {
                title: 'Prevent BACS modification within 5 days of collection cut-off',
                state: 'Ready for Testing',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['DirectDebit', 'Compliance'],
                description: 'Display friendly explanation when a scheduled collection is already locked with the bank.',
                acceptanceCriteria:
                  '<ul><li>UI disables immediate change and offers next-month effective date.</li></ul>',
              },
              {
                title: 'Fix missing mandate reference in confirmation PDF',
                state: 'Blocked',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 103',
                tags: ['DirectDebit'],
                adoWorkItemType: 'Bug',
                description: 'Mandate reference renders blank when CRM returns a migrated legacy supporter ID.',
                acceptanceCriteria: '',
              },
              {
                title: 'Generate annual Gift Aid tax statement PDF on demand',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'Platform\\Sprint 104',
                tags: ['SelfService', 'GiftAid'],
                description: 'Summarise all eligible donations for a selected UK tax year.',
                acceptanceCriteria: '',
              },
            ],
          },
          {
            title: 'GDPR Preference Centre & Supporter Consent Sync',
            state: 'Active',
            owner: 'Priya Patel',
            iteration: 'Platform\\Sprint 102',
            tags: ['GDPR', 'Consent'],
            description:
              '<p>Real-time two-way consent synchronisation between Customer Portal, Dynamics 365 CRM, and marketing automation.</p>',
            stories: [
              {
                title: 'Sync email, SMS, and post opt-outs to CRM within 60 seconds',
                state: 'Ready for Release',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['GDPR', 'Integration'],
                description:
                  '<p>Publish preference change events to the integration bus so outbound campaigns honour opt-outs immediately.</p>',
                acceptanceCriteria:
                  '<ul><li>Opt-out propagates to CRM and email provider within 60 seconds p99.</li><li>Audit log records channel, source, and UTC timestamp.</li></ul>',
              },
              {
                title: 'Support passwordless magic-link login for preference updates',
                state: 'Closed',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 101',
                tags: ['Auth', 'UX'],
                description: 'Send single-use 15-minute signed login links so supporters avoid password fatigue.',
                acceptanceCriteria:
                  '<ul><li>Tokens expire after 15 minutes or first use.</li><li>Rate limiter caps requests to 5 per hour per email.</li></ul>',
              },
              {
                title: 'Publish supporter retention metrics to Impact Data Warehouse',
                state: 'Ready for Development',
                owner: 'Jordan Chen',
                iteration: 'Platform\\Sprint 103',
                tags: ['Analytics', 'Integration'],
                description: 'Stream anonymised churn and pause cohorts to DataInsights for board dashboards.',
                acceptanceCriteria:
                  '<ul><li>Daily Parquet export lands in curated zone by 03:00 UTC.</li></ul>',
              },
              {
                title: 'Record supporter channel opt-in provenance for ICO audits',
                state: 'Ready for Testing',
                owner: 'Priya Patel',
                iteration: 'Platform\\Sprint 102',
                tags: ['GDPR', 'Compliance'],
                description: 'Capture source campaign code and privacy policy version whenever a supporter updates consent.',
                acceptanceCriteria:
                  '<ul><li>Consent history timeline is exportable as JSON for Subject Access Requests.</li></ul>',
              },
              {
                title: 'Add supporter address change sync to Dynamics 365 CRM',
                state: 'In Progress',
                owner: 'Alex Rivera',
                iteration: 'Platform\\Sprint 103',
                tags: ['SelfService', 'CRM'],
                description: 'Let supporters update postal address online and propagate changes to mailing fulfilment.',
                acceptanceCriteria:
                  '<ul><li>CRM address record updates within 2 minutes and flags Gift Aid review if moving outside UK.</li></ul>',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    baseId: 10300,
    areaPath: 'CoreDelivery',
    teamProject: 'CoreDelivery',
    title: 'HR & People Automation',
    state: 'Active',
    owner: 'Elena Rostova',
    iteration: 'CoreDelivery\\PI 2026 Q4',
    tags: ['HR', 'PeopleServices', 'Automation'],
    description:
      '<p>End-to-end digitisation of HR People Services workflows, eliminating Word-based forms, manual re-keying into HRIS, and email approval bottlenecks.</p>',
    epics: [
      {
        title: 'Contractual Change Automation',
        state: 'Active',
        owner: 'Elena Rostova',
        iteration: 'CoreDelivery\\Iteration 4',
        tags: ['HR', 'ContractualChange'],
        description:
          '<p>Streamline Fixed-Term Contract (FTC) extensions, working-pattern changes, and secondments from Line Manager request through DocuSign execution and HRIS filing.</p>',
        features: [
          {
            title: 'Contract Extension Request & Approval Workflow',
            state: 'In Progress',
            owner: 'Elena Rostova',
            iteration: 'CoreDelivery\\Iteration 4',
            tags: ['HR', 'FTC'],
            description:
              '<p>Online Line Manager request portal with Finance budget sign-off and automated HRIS updates.</p>',
            stories: [
              {
                title: 'Build Line Manager contract extension intake form',
                state: 'Ready for Release',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'FTC'],
                description:
                  '<p>Auto-populate employee grade, cost centre, and current contract end date from Entra ID and HRIS read API.</p>',
                acceptanceCriteria:
                  '<ul><li>Manager selects direct report from scoped picker.</li><li>New end date must be after current end date.</li><li>Mandatory funding code is validated before submission.</li></ul>',
              },
              {
                title: 'Route budget-impacting extensions to Finance Business Partner',
                state: 'In Progress',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'Approvals'],
                description: 'Trigger Power Automate approval chain when extension crosses fiscal year boundary.',
                acceptanceCriteria:
                  '<ul><li>Approval cards appear in Teams and email with SLA reminder at 48 hours.</li><li>Rejection captures mandatory rationale visible to requester.</li></ul>',
              },
              {
                title: 'Write approved FTC end date back to HRIS via REST API',
                state: 'Blocked',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'HRIS'],
                description: 'Update employee contract record without manual People Services re-keying.',
                acceptanceCriteria:
                  '<ul><li>API call retries transient 5xx responses up to 3 times.</li><li>Failures raise an actionable ticket in Service Desk queue.</li></ul>',
              },
              {
                title: 'Trigger DocuSign variation letter and archive signed PDF',
                state: 'Ready for Testing',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'DocuSign'],
                description: 'Generate branded variation letter from approved payload and file executed PDF in SharePoint.',
                acceptanceCriteria:
                  '<ul><li>DocuSign envelope merges employee name, role, and new end date accurately.</li><li>Signed PDF is filed in restricted HR document library.</li></ul>',
              },
            ],
          },
          {
            title: 'Flexible Working & Hours Change Automation',
            state: 'Active',
            owner: 'Maya Brooks',
            iteration: 'CoreDelivery\\Iteration 5',
            tags: ['HR', 'FlexibleWorking'],
            description: 'Automate statutory flexible working requests, pro-rata salary recalculation, and payroll notifications.',
            stories: [
              {
                title: 'Calculate pro-rata annual leave and FTE automatically',
                state: 'Ready for Development',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['HR', 'Payroll'],
                description: 'Compute updated FTE ratio and remaining bank holiday entitlement when contracted hours change.',
                acceptanceCriteria:
                  '<ul><li>Calculation matches HR Payroll spreadsheet across 15 edge-case scenarios.</li></ul>',
              },
              {
                title: 'Send automated payroll cut-off summary digest',
                state: 'New',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['HR', 'Payroll'],
                description: 'Compile all approved contractual changes prior to the 12th-of-month payroll freeze.',
                acceptanceCriteria: '',
              },
              {
                title: 'Fix timezone offset on effective-date payroll export',
                state: 'Resolved',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'Payroll'],
                adoWorkItemType: 'Bug',
                description: 'BST/UTC midnight conversion shifted effective dates backwards by one day.',
                acceptanceCriteria:
                  '<ul><li>All effective dates serialise as date-only ISO strings (<code>YYYY-MM-DD</code>).</li></ul>',
              },
            ],
          },
          {
            title: 'HR Case SLA & People Services Queue Dashboard',
            state: 'New',
            owner: 'Elena Rostova',
            iteration: 'CoreDelivery\\Iteration 5',
            tags: ['HR', 'Reporting'],
            description: 'Operational visibility into open contractual cases, bottleneck stages, and SLA compliance.',
            stories: [
              {
                title: 'Track end-to-end cycle time per contractual change type',
                state: 'New',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['HR', 'Metrics'],
                description: 'Record stage entry and exit timestamps for request, approval, HRIS update, and signature.',
                acceptanceCriteria:
                  '<ul><li>Dashboard displays median and p90 turnaround time by change category.</li></ul>',
              },
              {
                title: 'Escalate stalled manager approvals after 5 working days',
                state: 'Done',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 3',
                tags: ['HR', 'Approvals'],
                description: 'Notify People Services coordinator when an approval breaches SLA.',
                acceptanceCriteria:
                  '<ul><li>Escalation excludes UK public holidays.</li></ul>',
              },
              {
                title: 'Export monthly HR People Services SLA pack to CSV',
                state: 'Ready for Release',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['HR', 'Reporting'],
                description: 'Provide downloadable case turnaround breakdown by directorate for monthly HR ops review.',
                acceptanceCriteria:
                  '<ul><li>CSV excludes employee salary fields and includes case reference, stage durations, and SLA status.</li></ul>',
              },
              {
                title: 'Add filter by HR business partner on open cases queue',
                state: 'Active',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['HR', 'UX'],
                description: 'Enable People Services advisors to slice open contractual cases by assigned HRBP.',
                acceptanceCriteria:
                  '<ul><li>Selected filter persists in URL query parameters for shareable team views.</li></ul>',
              },
            ],
          },
        ],
      },
      {
        title: 'Joiner, Mover & Leaver (JML) Identity Orchestration',
        state: 'Active',
        owner: 'Maya Brooks',
        iteration: 'CoreDelivery\\Iteration 4',
        tags: ['JML', 'Identity', 'Security'],
        description:
          '<p>Synchronise HRIS starter/leaver events with Microsoft Entra ID, ServiceNow hardware provisioning, and licence reclamation.</p>',
        features: [
          {
            title: 'Automated Starter Provisioning & Entra ID Sync',
            state: 'In Progress',
            owner: 'Maya Brooks',
            iteration: 'CoreDelivery\\Iteration 4',
            tags: ['JML', 'EntraID'],
            description: 'Provision day-one Entra ID accounts, department groups, and M365 licences 5 days before start date.',
            stories: [
              {
                title: 'Map HRIS department codes to Entra ID dynamic security groups',
                state: 'In Progress',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['JML', 'EntraID'],
                description: 'Maintain declarative mapping table for UK HQ and international hub teams.',
                acceptanceCriteria:
                  '<ul><li>New joiners receive correct Teams channels and SharePoint access automatically.</li></ul>',
              },
              {
                title: 'Spike HRIS webhook vs nightly delta polling reliability',
                state: 'Closed',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 3',
                tags: ['JML', 'Integration'],
                adoWorkItemType: 'Spike',
                description: 'Assess HRIS vendor webhook delivery guarantees and replay capabilities.',
                acceptanceCriteria:
                  '<ul><li>Decision record published in SharedServices ADR repository.</li></ul>',
              },
              {
                title: 'Trigger laptop dispatch ticket in Service Desk on contract sign',
                state: 'Ready for Testing',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 4',
                tags: ['JML', 'ServiceDesk'],
                description: 'Create pre-populated hardware fulfilment task once DocuSign contract is completed.',
                acceptanceCriteria:
                  '<ul><li>Ticket includes role profile, delivery address, and confirmed start date.</li></ul>',
              },
              {
                title: 'Handle deferred start-date updates without duplicate accounts',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['JML'],
                description: 'Adjust scheduled activation date when HR pushes back a joiner&rsquo;s start date.',
                acceptanceCriteria: '',
              },
            ],
          },
          {
            title: 'Leaver Access Revocation & Licence Reclamation',
            state: 'At Risk',
            owner: 'Jordan Chen',
            iteration: 'CoreDelivery\\Iteration 5',
            tags: ['JML', 'Security'],
            description:
              '<p>Revoke Entra ID sessions at 17:30 on final working day and reclaim unused M365/ADO licences after 30-day mailbox hold.</p>',
            stories: [
              {
                title: 'Revoke refresh tokens and block sign-in at leaver end-of-day',
                state: 'At Risk',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['JML', 'Security'],
                description: 'Invoke Microsoft Graph <code>revokeSignInSessions</code> automatically based on HRIS termination timestamp.',
                acceptanceCriteria:
                  '<ul><li>Sign-in blocked within 15 minutes of scheduled departure time.</li><li>Audit event logged to Sentinel SIEM.</li></ul>',
              },
              {
                title: 'Reclaim unused Visual Studio and ADO Basic licences after 30 days',
                state: 'Ready for Development',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['JML', 'FinOps'],
                description: 'Downgrade inactive leaver accounts to Stakeholder tier to recover monthly SaaS spend.',
                acceptanceCriteria:
                  '<ul><li>Monthly FinOps report shows recovered licence count and GBP savings.</li></ul>',
              },
              {
                title: 'Convert leaver mailbox to shared mailbox with manager delegation',
                state: 'Done',
                owner: 'Maya Brooks',
                iteration: 'CoreDelivery\\Iteration 3',
                tags: ['JML', 'Exchange'],
                description: 'Preserve continuity for line managers while removing paid Exchange Online licence.',
                acceptanceCriteria:
                  '<ul><li>Line manager receives read-only access for 30 days by default.</li></ul>',
              },
              {
                title: 'Send automated 7-day pre-leaver device return instructions',
                state: 'Ready for Development',
                owner: 'Elena Rostova',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['JML', 'ServiceDesk'],
                description: 'Email pre-paid courier instructions and IT checklist to departing colleagues one week before exit.',
                acceptanceCriteria:
                  '<ul><li>Email includes tracked courier booking link and Service Desk return reference.</li></ul>',
              },
              {
                title: 'Reconcile Entra ID active accounts against HRIS monthly headcount',
                state: 'In Progress',
                owner: 'Jordan Chen',
                iteration: 'CoreDelivery\\Iteration 5',
                tags: ['JML', 'Security'],
                description: 'Detect orphaned active accounts missing from the current HRIS roster and raise security review.',
                acceptanceCriteria:
                  '<ul><li>Reconciliation report runs on the 1st of each month and flags discrepancies to InfoSec.</li></ul>',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    baseId: 10400,
    areaPath: 'DataInsights',
    teamProject: 'DataInsights',
    title: 'Analytics & Impact Reporting',
    state: 'Active',
    owner: 'Sam Okafor',
    iteration: 'DataInsights\\PI 2026 Q4',
    tags: ['DataPlatform', 'BI', 'Impact'],
    description:
      '<p>Enterprise analytics lakehouse and Power BI reporting suite consolidating programme reach, grant burn-rate, and organisational OKR outcomes.</p>',
    epics: [
      {
        title: 'Organisational OKR & Reach Lakehouse',
        state: 'Active',
        owner: 'Sam Okafor',
        iteration: 'DataInsights\\Sprint 14',
        tags: ['OKR', 'Lakehouse'],
        description:
          '<p>Unify quarterly OKR submissions, nutrition assessment outputs, and supporter cohort metrics in a governed Microsoft Fabric medallion lakehouse.</p>',
        features: [
          {
            title: 'Bronze-to-Gold Programme Reach Pipelines',
            state: 'In Progress',
            owner: 'Sam Okafor',
            iteration: 'DataInsights\\Sprint 14',
            tags: ['Fabric', 'ETL'],
            description: 'Automated ingestion and deduplication of child-reach indicators from 38 country offices.',
            stories: [
              {
                title: 'Ingest anonymised CBM diet affordability feeds into Bronze zone',
                state: 'In Progress',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 14',
                tags: ['Fabric', 'CBM'],
                description:
                  '<p>Land JSON assessment summaries from the CBM cloud sync service into partitioned Delta tables.</p>',
                acceptanceCriteria:
                  '<ul><li>Schema validation rejects malformed records to quarantine folder.</li><li>Pipeline completes in under 5 minutes for 10,000 assessment records.</li></ul>',
              },
              {
                title: 'Build deduplicated child-reach Gold semantic model',
                state: 'Ready for Testing',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 14',
                tags: ['Fabric', 'SemanticModel'],
                description: 'Prevent double-counting children reached across overlapping nutrition and education grants.',
                acceptanceCriteria:
                  '<ul><li>DAX measures reconcile against Q3 audited impact spreadsheet.</li></ul>',
              },
              {
                title: 'Fix null country-code join dropping regional totals',
                state: 'Ready for Release',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 14',
                tags: ['ETL', 'DataQuality'],
                adoWorkItemType: 'Bug',
                description: 'Inner join on ISO-3166 lookup silently excluded multi-country regional grants.',
                acceptanceCriteria:
                  '<ul><li>Left outer join maps multi-country grants to <code>REGIONAL</code> bucket with automated data-quality alert.</li></ul>',
              },
              {
                title: 'Schedule automated Great Expectations data-quality checks',
                state: 'Closed',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 13',
                tags: ['DataQuality', 'Fabric'],
                description: 'Run freshness, uniqueness, and range assertions after every nightly pipeline execution.',
                acceptanceCriteria:
                  '<ul><li>Failed assertions post summary card to Data Ops Teams channel.</li></ul>',
              },
            ],
          },
          {
            title: 'Executive OKR & Board Scorecard',
            state: 'Active',
            owner: 'Jordan Chen',
            iteration: 'DataInsights\\Sprint 15',
            tags: ['PowerBI', 'OKR'],
            description:
              '<p>Interactive Power BI scorecard combining quantitative KPIs with qualitative RAG narratives for Leadership Team reviews.</p>',
            stories: [
              {
                title: 'Design department-level OKR drill-through report page',
                state: 'Ready for Development',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['PowerBI', 'OKR'],
                description: 'Allow directors to drill from organisational objective down to quarterly key results and owners.',
                acceptanceCriteria:
                  '<ul><li>Row-level security restricts draft commentary to authorised department leads.</li><li>Report loads in under 2 seconds on Power BI Service.</li></ul>',
              },
              {
                title: 'Integrate Customer Portal retention KPIs into Executive view',
                state: 'New',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['PowerBI', 'Fundraising'],
                description: 'Surface regular-giver retention and appeal conversion rates alongside programme delivery KPIs.',
                acceptanceCriteria: '',
              },
              {
                title: 'Spike Power BI Direct Lake cold-cache latency',
                state: 'Done',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 13',
                tags: ['PowerBI', 'Performance'],
                adoWorkItemType: 'Spike',
                description: 'Compare Direct Lake vs Import mode performance on 12M-row grant ledger.',
                acceptanceCriteria:
                  '<ul><li>Benchmark findings shared with BI guild; Direct Lake selected for Gold tables.</li></ul>',
              },
              {
                title: 'Add quarterly RAG narrative commentary table to OKR scorecard',
                state: 'In Progress',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['PowerBI', 'OKR'],
                description: 'Display qualitative progress notes and mitigation actions beside each Red/Amber key result.',
                acceptanceCriteria:
                  '<ul><li>Commentary refreshes within 15 minutes of OKR submission save.</li></ul>',
              },
              {
                title: 'Schedule automated PDF board pack snapshot on quarter close',
                state: 'Ready for Testing',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['PowerBI', 'Reporting'],
                description: 'Generate archived PDF executive pack at 18:00 UTC on the final working day of each quarter.',
                acceptanceCriteria:
                  '<ul><li>PDF archives automatically to Strategy SharePoint library with quarter metadata tag.</li></ul>',
              },
            ],
          },
        ],
      },
      {
        title: 'Institutional Donor Compliance Reporting',
        state: 'Active',
        owner: 'Sam Okafor',
        iteration: 'DataInsights\\Sprint 15',
        tags: ['Grants', 'Compliance'],
        description:
          '<p>Standardised FCDO, ECHO, and USAID financial burn-rate and variance reporting packs with full audit lineage.</p>',
        features: [
          {
            title: 'Automated Grant Burn-Rate & Variance Alerts',
            state: 'In Progress',
            owner: 'Sam Okafor',
            iteration: 'DataInsights\\Sprint 15',
            tags: ['Grants', 'Finance'],
            description: 'Flag underspend or overspend exceeding ±12% against phased grant budgets.',
            stories: [
              {
                title: 'Compute phased budget vs actuals burn-rate by grant code',
                state: 'In Progress',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Grants', 'Finance'],
                description: 'Join ERP ledger postings with grant milestone schedules to calculate monthly variance.',
                acceptanceCriteria:
                  '<ul><li>Variance percentages match Finance monthly pack to 2 decimal places.</li></ul>',
              },
              {
                title: 'Notify grant managers when 90-day closeout window opens',
                state: 'Ready for Development',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Grants', 'Alerts'],
                description: 'Send structured closeout checklist reminder 90, 60, and 30 days prior to grant end.',
                acceptanceCriteria:
                  '<ul><li>Reminders include deep link to grant compliance workspace.</li></ul>',
              },
              {
                title: 'Export FCDO logframe indicator pack to Excel template',
                state: 'Blocked',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Grants', 'FCDO'],
                description: 'Populate official FCDO quarterly logframe workbook preserving locked formulas.',
                acceptanceCriteria: '',
              },
            ],
          },
          {
            title: 'Data Lineage & GDPR Retention Catalogue',
            state: 'Active',
            owner: 'Jordan Chen',
            iteration: 'DataInsights\\Sprint 14',
            tags: ['Governance', 'GDPR'],
            description: 'Register Gold datasets in Microsoft Purview with automated retention classifications.',
            stories: [
              {
                title: 'Register Grants and Supporter Gold tables in Purview',
                state: 'Resolved',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 14',
                tags: ['Governance', 'Purview'],
                description: 'Scan Fabric lakehouse schemas and attach data steward ownership metadata.',
                acceptanceCriteria:
                  '<ul><li>100% of Gold tables display assigned steward and sensitivity label.</li></ul>',
              },
              {
                title: 'Automate 7-year financial record retention tagging',
                state: 'New',
                owner: 'Unassigned',
                iteration: 'DataInsights\\Sprint 16',
                tags: ['Governance', 'Compliance'],
                description: 'Apply immutable retention labels to statutory donor audit extracts.',
                acceptanceCriteria: '',
              },
              {
                title: 'Publish self-service data dictionary for country offices',
                state: 'Closed',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 13',
                tags: ['Governance', 'Documentation'],
                description: 'Expose plain-English indicator definitions and calculation lineage.',
                acceptanceCriteria:
                  '<ul><li>Dictionary is searchable by KPI name and donor code.</li></ul>',
              },
              {
                title: 'Configure Purview sensitivity label propagation to Power BI exports',
                state: 'Ready for Development',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Governance', 'Security'],
                description: 'Ensure Excel and PDF downloads inherit Confidential classification labels from Gold models.',
                acceptanceCriteria:
                  '<ul><li>Exported workbooks carry MIP sensitivity metadata verified in Microsoft 365 compliance centre.</li></ul>',
              },
              {
                title: 'Add automated PII column scanner to Bronze landing pipelines',
                state: 'Active',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Governance', 'GDPR'],
                description: 'Block unmasked email or national-ID columns from progressing into Silver analytical tables.',
                acceptanceCriteria:
                  '<ul><li>Scanner halts promotion and alerts data steward when unexpected PII pattern is detected.</li></ul>',
              },
              {
                title: 'Build ECHO humanitarian funding expenditure reconciliation view',
                state: 'In Progress',
                owner: 'Sam Okafor',
                iteration: 'DataInsights\\Sprint 15',
                tags: ['Grants', 'ECHO'],
                description: 'Map ERP project cost centres to ECHO budget chapters with multi-currency EUR conversion.',
                acceptanceCriteria:
                  '<ul><li>EUR totals reconcile to Finance trial balance within ±0.50 EUR rounding tolerance.</li></ul>',
              },
              {
                title: 'Validate USAID quarterly indicator rollup against field tracker',
                state: 'Resolved',
                owner: 'Jordan Chen',
                iteration: 'DataInsights\\Sprint 14',
                tags: ['Grants', 'USAID'],
                description: 'Automate variance checks between country-office indicator spreadsheets and Fabric Gold totals.',
                acceptanceCriteria:
                  '<ul><li>Discrepancies above 1% are highlighted in automated QA exception report.</li></ul>',
              },
            ],
          },
        ],
      },
    ],
  },
];

function buildScaleDataset(): AdoWorkItem[] {
  const items: AdoWorkItem[] = [];
  const byId = new Map<number, AdoWorkItem>();

  const addItem = (item: AdoWorkItem): AdoWorkItem => {
    items.push(item);
    byId.set(item.id, item);
    return item;
  };

  const addRelation = (sourceId: number, relation: AdoRelation): void => {
    const source = byId.get(sourceId);
    if (!source) {
      throw new Error(`Scale dataset: missing source item #${sourceId}`);
    }
    const duplicate = source.relations.some(
      (r) => r.rel === relation.rel && r.targetId === relation.targetId
    );
    if (!duplicate) {
      source.relations.push(relation);
    }
  };

  const linkHierarchy = (parentId: number, childId: number, comment?: string): void => {
    addRelation(parentId, {
      rel: 'System.LinkTypes.Hierarchy-Forward',
      targetId: childId,
      ...(comment ? { comment } : {}),
    });
    addRelation(childId, {
      rel: 'System.LinkTypes.Hierarchy-Reverse',
      targetId: parentId,
      ...(comment ? { comment } : {}),
    });
  };

  const linkDependency = (dependentId: number, blockerId: number, comment: string): void => {
    addRelation(dependentId, {
      rel: 'System.LinkTypes.Dependency-Reverse',
      targetId: blockerId,
      comment,
    });
    addRelation(blockerId, {
      rel: 'System.LinkTypes.Dependency-Forward',
      targetId: dependentId,
      comment,
    });
  };

  const linkRelated = (firstId: number, secondId: number, comment: string): void => {
    addRelation(firstId, {
      rel: 'System.LinkTypes.Related',
      targetId: secondId,
      comment,
    });
    addRelation(secondId, {
      rel: 'System.LinkTypes.Related',
      targetId: firstId,
      comment,
    });
  };

  // Track notable IDs for deterministic cross-board dependency wiring
  const keyIds: Record<string, number> = {};

  // 1. Build Epic -> Feature -> Story trees across 4 board lanes
  for (const lane of BOARD_LANES) {
    let nextId = lane.baseId;

    lane.epics.forEach((epicSeed, epicIdx) => {
      const epicId = nextId++;
      addItem({
        id: epicId,
        type: 'Epic',
        adoWorkItemType: 'Epic',
        title: epicSeed.title,
        state: epicSeed.state,
        owner: epicSeed.owner,
        areaPath: lane.areaPath,
        teamProject: lane.teamProject,
        iterationPath: epicSeed.iteration,
        tags: epicSeed.tags,
        description: epicSeed.description,
        acceptanceCriteria: '',
        relations: [],
      });
      keyIds[`${lane.baseId}-E${epicIdx}`] = epicId;

      epicSeed.features.forEach((featureSeed, featIdx) => {
        const featureId = nextId++;
        addItem({
          id: featureId,
          type: 'Feature',
          adoWorkItemType: 'Feature',
          title: featureSeed.title,
          state: featureSeed.state,
          owner: featureSeed.owner,
          areaPath: lane.areaPath,
          teamProject: lane.teamProject,
          iterationPath: featureSeed.iteration,
          tags: featureSeed.tags,
          description: featureSeed.description,
          acceptanceCriteria: featureSeed.acceptanceCriteria ?? '',
          relations: [],
        });
        linkHierarchy(epicId, featureId);
        keyIds[`${lane.baseId}-E${epicIdx}-F${featIdx}`] = featureId;

        featureSeed.stories.forEach((storySeed, storyIdx) => {
          const storyId = nextId++;
          addItem({
            id: storyId,
            type: 'Story',
            adoWorkItemType: storySeed.adoWorkItemType ?? 'User Story',
            title: storySeed.title,
            state: storySeed.state,
            owner: storySeed.owner,
            areaPath: lane.areaPath,
            teamProject: lane.teamProject,
            iterationPath: storySeed.iteration,
            tags: storySeed.tags,
            description: storySeed.description,
            acceptanceCriteria: storySeed.acceptanceCriteria,
            relations: [],
          });
          linkHierarchy(featureId, storyId);
          keyIds[`${lane.baseId}-E${epicIdx}-F${featIdx}-S${storyIdx}`] = storyId;
        });
      });
    });
  }

  // 2. Build SharedServices Lane (Architecture & Governance Epics/Features/Stories)
  const sharedServicesItems: Array<{
    id: number;
    type: WorkItemType;
    adoWorkItemType: string;
    title: string;
    state: string;
    owner: string;
    tags: string[];
    description: string;
    acceptanceCriteria: string;
    parentId?: number;
  }> = [
    {
      id: 10504,
      type: 'Epic',
      adoWorkItemType: 'Epic',
      title: 'Enterprise Integration & API Gateway Discovery',
      state: 'Active',
      owner: 'Maya Brooks',
      tags: ['Architecture', 'APIM'],
      description:
        '<p>Define shared Azure API Management patterns, OAuth2 token exchange, and observability standards for cross-board integrations.</p>',
      acceptanceCriteria: '',
    },
    {
      id: 10505,
      type: 'Feature',
      adoWorkItemType: 'Feature',
      title: 'Shared Entra ID OAuth2 App Registration Blueprint',
      state: 'In Progress',
      owner: 'Maya Brooks',
      tags: ['Security', 'EntraID'],
      description:
        '<p>Standard Terraform module for provisioning delegated MSAL scopes and managed-identity service principals.</p>',
      acceptanceCriteria: '',
      parentId: 10504,
    },
    {
      id: 10506,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Publish Terraform module for Entra ID API permissions',
      state: 'Ready for Testing',
      owner: 'Maya Brooks',
      tags: ['Security', 'Terraform'],
      description: 'Automate least-privilege delegated scope grants and admin consent documentation.',
      acceptanceCriteria:
        '<ul><li>Module passes <code>terraform validate</code> and Checkov security scan.</li><li>Sample PR demonstrates onboarding a new internal API.</li></ul>',
      parentId: 10505,
    },
    {
      id: 10507,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Document cross-project Azure Service Bus topic conventions',
      state: 'Done',
      owner: 'Sam Okafor',
      tags: ['Architecture', 'Messaging'],
      description: 'Establish dead-letter retention, schema versioning, and naming standards for domain events.',
      acceptanceCriteria:
        '<ul><li>Published to <a href="https://dev.azure.com/example-org/SharedServices/_wiki">SharedServices Engineering Standards</a>.</li></ul>',
      parentId: 10505,
    },
    {
      id: 10508,
      type: 'Epic',
      adoWorkItemType: 'Epic',
      title: 'SharedServices Architecture Discovery & Prioritisation',
      state: 'Active',
      owner: 'Sam Okafor',
      tags: ['Discovery', 'Architecture'],
      description: 'Validate architectural fit, shared data contracts, and hand off to delivery squads.',
      acceptanceCriteria: '',
    },
    {
      id: 10509,
      type: 'Feature',
      adoWorkItemType: 'Feature',
      title: 'Cross-Team Architecture Review Gate',
      state: 'Active',
      owner: 'Maya Brooks',
      tags: ['Governance', 'Discovery'],
      description: 'Lightweight fortnightly architecture review ensuring shared data contracts and security posture.',
      acceptanceCriteria: '',
      parentId: 10508,
    },
  ];

  for (const item of sharedServicesItems) {
    addItem({
      id: item.id,
      type: item.type,
      adoWorkItemType: item.adoWorkItemType,
      title: item.title,
      state: item.state,
      owner: item.owner,
      areaPath: 'SharedServices',
      teamProject: 'SharedServices',
      iterationPath: 'SharedServices\\2026 Q4',
      tags: item.tags,
      description: item.description,
      acceptanceCriteria: item.acceptanceCriteria,
      relations: [],
    });
    if (item.parentId) {
      linkHierarchy(item.parentId, item.id);
    }
  }

  // 3. Build CoreDelivery Backlog & Orphan Items (1 Epic -> 1 Feature -> 2 Stories + 2 orphan Features + 3 orphan Stories = 5 orphan-flagged items)
  const backlogItems: Array<{
    id: number;
    type: WorkItemType;
    adoWorkItemType: string;
    title: string;
    state: string;
    owner: string;
    tags: string[];
    description: string;
    acceptanceCriteria: string;
    parentId?: number;
  }> = [
    {
      id: 10601,
      type: 'Epic',
      adoWorkItemType: 'Epic',
      title: 'Legacy SharePoint Intranet Decommissioning',
      state: 'Active',
      owner: 'Elena Rostova',
      tags: ['Legacy', 'Migration'],
      description:
        '<p>Retire unsupported SharePoint 2016 subsites and archive statutory records prior to licence renewal.</p>',
      acceptanceCriteria: '',
    },
    {
      id: 10602,
      type: 'Feature',
      adoWorkItemType: 'Feature',
      title: 'Archive Historical Policy Document Libraries',
      state: 'In Progress',
      owner: 'Maya Brooks',
      tags: ['Legacy', 'SharePoint'],
      description: 'Export read-only policy archives with preserved version metadata to cold storage.',
      acceptanceCriteria: '',
      parentId: 10601,
    },
    {
      id: 10603,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Inventory active subsites and content owners',
      state: 'Done',
      owner: 'Maya Brooks',
      tags: ['Legacy', 'Audit'],
      description: 'Generate site usage report across all legacy intranet collections.',
      acceptanceCriteria:
        '<ul><li>Every active subsite has a named business owner or decommissioning sign-off.</li></ul>',
      parentId: 10602,
    },
    {
      id: 10604,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Migrate HR policy PDFs to new SharePoint Online hub',
      state: 'Ready for Development',
      owner: 'Elena Rostova',
      tags: ['Legacy', 'HR'],
      description: 'Transfer active HR handbook documents and configure URL redirects.',
      acceptanceCriteria: '',
      parentId: 10602,
    },
    // Orphan Features (no parent at all -> orphan health flag)
    {
      id: 10605,
      type: 'Feature',
      adoWorkItemType: 'Feature',
      title: 'Ad-hoc Service Desk Power BI Connector',
      state: 'New',
      owner: 'Unassigned',
      tags: ['Orphan', 'ServiceDesk'],
      description: 'Unparented backlog feature requesting automated Service Desk ticket exports for monthly ops reviews.',
      acceptanceCriteria: '',
    },
    {
      id: 10606,
      type: 'Feature',
      adoWorkItemType: 'Feature',
      title: 'Country Office Bandwidth Telemetry Pilot',
      state: 'At Risk',
      owner: 'Maya Brooks',
      tags: ['Orphan', 'Networking'],
      description: 'Pilot synthetic latency probes across 6 regional offices to inform offline-sync thresholds.',
      acceptanceCriteria: '',
    },
    // Orphan Stories (no parent at all -> orphan health flag)
    {
      id: 10607,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Rotate expired SMTP relay credentials for legacy scanner',
      state: 'Blocked',
      owner: 'Unassigned',
      tags: ['Orphan', 'Ops'],
      description: 'Replace expiring app password on London HQ multifunction printers with OAuth2 relay.',
      acceptanceCriteria: '',
    },
    {
      id: 10608,
      type: 'Story',
      adoWorkItemType: 'Bug',
      title: 'Fix broken SSO redirect on legacy Expenses bookmark',
      state: 'Ready for Development',
      owner: 'Jordan Chen',
      tags: ['Orphan', 'Auth'],
      description: 'Old intranet bookmark points to deprecated ADFS endpoint instead of Entra ID.',
      acceptanceCriteria:
        '<ul><li>Legacy URL issues HTTP 301 redirect to Entra ID SSO entry point.</li></ul>',
    },
    {
      id: 10609,
      type: 'Story',
      adoWorkItemType: 'User Story',
      title: 'Audit unused Azure DevOps personal access tokens',
      state: 'New',
      owner: 'Unassigned',
      tags: ['Orphan', 'Security'],
      description: 'Identify PATs older than 90 days and notify owners to migrate to Entra ID tokens.',
      acceptanceCriteria: '',
    },
  ];

  for (const item of backlogItems) {
    addItem({
      id: item.id,
      type: item.type,
      adoWorkItemType: item.adoWorkItemType,
      title: item.title,
      state: item.state,
      owner: item.owner,
      areaPath: 'CoreDelivery',
      teamProject: 'CoreDelivery',
      iterationPath: 'CoreDelivery\\Backlog',
      tags: item.tags,
      description: item.description,
      acceptanceCriteria: item.acceptanceCriteria,
      relations: [],
    });
    if (item.parentId) {
      linkHierarchy(item.parentId, item.id);
    }
  }

  // 4. Wire 14 Cross-Board Dependencies (including 6 same-tier cross-board links to stress-test dynamic gutter routing)
  // --- Same-tier cross-board dependencies (6) ---
  // (1) Story (DataInsights) Depends On Story (Platform) [Story -> Story]
  linkDependency(
    keyIds['10400-E0-F0-S0'], // Ingest anonymised CBM diet affordability feeds into Bronze zone
    keyIds['10100-E1-F1-S2'], // Publish anonymised assessment telemetry to Data Lake
    'Bronze ingestion pipeline depends on CBM v2.1 telemetry producer schema'
  );

  // (2) Story (DataInsights) Depends On Story (Platform) [Story -> Story]
  linkDependency(
    keyIds['10400-E0-F1-S1'], // Integrate Customer Portal retention KPIs into Executive view
    keyIds['10200-E1-F1-S2'], // Publish supporter retention metrics to Impact Data Warehouse
    'Executive scorecard requires daily supporter retention Parquet feed'
  );

  // (3) Story (CoreDelivery) Depends On Story (SharedServices) [Story -> Story]
  linkDependency(
    keyIds['10300-E0-F0-S2'], // Write approved FTC end date back to HRIS via REST API
    10506, // Publish Terraform module for Entra ID API permissions
    'HRIS write-back service principal requires approved Entra ID Terraform blueprint'
  );

  // (4) Feature (Platform) Depends On Feature (SharedServices) [Feature -> Feature]
  linkDependency(
    keyIds['10100-E1-F1'], // Offline-First Assessment Cloud Sync
    10505, // Shared Entra ID OAuth2 App Registration Blueprint
    'Cloud sync client uses shared Entra ID delegated scope registration'
  );

  // (5) Feature (CoreDelivery) Depends On Feature (Platform) [Feature -> Feature]
  linkDependency(
    keyIds['10300-E1-F0'], // Automated Starter Provisioning & Entra ID Sync
    keyIds['10200-E1-F1'], // GDPR Preference Centre & Supporter Consent Sync
    'Shared Service Bus event envelope alignment across CRM and JML orchestrators'
  );

  // (6) Epic (CoreDelivery) Related <-> Epic (DataInsights) [Epic <-> Epic]
  linkRelated(
    keyIds['10300-E0'], // Contractual Change Automation
    keyIds['10400-E0'], // Organisational OKR & Reach Lakehouse
    'People Services turnaround KPIs feed into quarterly organisational OKR reporting'
  );

  // --- Cross-tier Dependency-Reverse / Dependency-Forward (4) ---
  // (7) Story (Platform) Depends On Feature (CoreDelivery) [Story -> Feature]
  linkDependency(
    keyIds['10100-E0-F1-S2'], // Bulk convert 2019–2025 country office archives
    10602, // Archive Historical Policy Document Libraries
    'SharePoint archive export utility shared with legacy intranet decommissioning'
  );

  // (8) Story (CoreDelivery) Depends On Feature (SharedServices) [Story -> Feature]
  linkDependency(
    keyIds['10300-E1-F1-S0'], // Revoke refresh tokens and block sign-in at leaver end-of-day
    10505, // Shared Entra ID OAuth2 App Registration Blueprint
    'Requires Graph User.RevokeSessions.All permission approval from SharedServices Security'
  );

  // (9) Feature (DataInsights) Depends On Epic (Platform) [Feature -> Epic]
  linkDependency(
    keyIds['10400-E1-F1'], // Data Lineage & GDPR Retention Catalogue
    keyIds['10200-E1'], // Customer Self-Service Portal
    'Purview retention catalogue tracks Customer Portal consent and tax statement tables'
  );

  // (10) Story (DataInsights) Depends On Feature (SharedServices) [Story -> Feature]
  linkDependency(
    keyIds['10400-E1-F0-S2'], // Export FCDO logframe indicator pack to Excel template
    10509, // Cross-Team Architecture Review Gate
    'Awaiting architecture sign-off on SharePoint template storage and signing'
  );

  // --- Cross-board Related (3) ---
  // (11) Epic (DataInsights) Related <-> Epic (SharedServices)
  linkRelated(
    keyIds['10400-E0'], // Organisational OKR & Reach Lakehouse
    10508, // SharedServices Architecture Discovery & Prioritisation
    'Aligned with SharedServices quarterly architecture discovery'
  );

  // (12) Feature (Platform) Related <-> Feature (CoreDelivery) [same-tier Feature <-> Feature]
  linkRelated(
    keyIds['10100-E1-F1'], // Offline-First Assessment Cloud Sync
    10606, // Country Office Bandwidth Telemetry Pilot
    'Bandwidth telemetry pilot informs offline chunk size and retry backoff'
  );

  // (13) Story (CoreDelivery) Cross-Board Skipped-Tier Parent -> Epic (SharedServices)
  linkHierarchy(
    10508, // SharedServices Architecture Discovery & Prioritisation
    keyIds['10300-E0-F0-S0'], // Build Line Manager contract extension form (CoreDelivery)
    'Cross-board traceability to SharedServices discovery Epic'
  );

  // (14) Epic (Platform) Related <-> Epic (SharedServices)
  linkRelated(
    10504, // Enterprise Integration & API Gateway Discovery
    keyIds['10100-E1'], // CBM Desktop Shell & Cloud Synchronisation (Platform)
    'Cross-board alignment with Enterprise Integration & API Gateway Discovery'
  );

  return items;
}

export const SCALE_ADO_WORK_ITEMS: AdoWorkItem[] = buildScaleDataset();
