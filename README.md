# ADO Forest Viewer

> **See the whole portfolio across every Azure DevOps board — without fighting ADO charts, flat queries, or broken rollups.**

Azure DevOps is great at storing work items, but painful when you need to answer simple cross-team questions:
- *"What actually depends on what across our 3–9 delivery projects?"*
- *"Which Epics, Features, or Stories are orphaned, missing Acceptance Criteria, or skipping hierarchy tiers?"*
- *"How do I walk a business stakeholder through what we're building without drowning them in backlog IDs and query tables?"*

**ADO Forest Viewer** turns multi-project Azure DevOps backlogs into a clean, interactive **Epic → Feature → Story** swimlane forest — with built-in backlog pruning diagnostics, a plain-English **Stakeholder Mode**, and zero-backend **Entra ID SSO** hosting on Azure Static Web Apps (Free tier, £0/month).

---

## Highlights

### 1. Multi-Board Swimlane Forest & Cross-Board Dependencies
Every board / area path gets its own clean swimlane with `Epic → Feature → Story` columns, vertical tier guides, pan/drag & `Ctrl + wheel` zoom, tier-depth collapsing (`Epics | Features | All`), lineage focus highlighting, and non-clipping cross-board dependency arcs.

![Graph View — Multi-Board Swimlanes & Cross-Board Dependencies](docs/screenshots/graph-overview.png)

### 2. Rich Inspector & Backlog Hygiene Radar
Click any card to inspect sanitised rich-HTML **Descriptions** and **Acceptance Criteria**, progress rollups, incoming/outgoing links (click any link to auto-pan straight to it), and one-click **Open in ADO** deep links.

The built-in **Summary** popover surfaces instant pruning diagnostics — every count is a one-click filter:
- **Totals by Tier** (`Epics`, `Features`, `Stories` with `active · done` counts)
- **Orphans by Tier** (`Orphan Features`, `Orphan Stories`)
- **Skipped Tier Parents** (e.g. a Story linked directly to an Epic)
- **Empty Parents (No Children)** (Epics or Features with zero child work items)
- **Missing Acceptance Criteria (Stories)** & **Blocked / At Risk**

![Inspector Drawer — Rich HTML, Cross-Board Links & Diagnostics](docs/screenshots/inspector-drawer.png)

### 3. Stakeholder Mode & Shareable Views
Toggle **Stakeholder** mode to hide technical `#ID`s, tags, and internal health flags for clean business walkthroughs — and copy the URL to share your exact view, filters, selected item, and project selection directly in Teams.

![Stakeholder Mode — Clean Business Walkthrough View](docs/screenshots/stakeholder-mode.png)

### 4. Collapsible Tree List View (Desktop & Mobile)
Switch seamlessly to a hierarchical Tree List view with shared tier-depth controls (`Epics | Features | All`), progress bars, and clickable cross-board dependency jump chips.

![Tree List View — Collapsible Hierarchy & Dependency Chips](docs/screenshots/tree-list.png)

---

## Quick Start (Offline Demo in 30 Seconds)

No Azure DevOps connection or credentials are required to try it locally — two fictional datasets are built in (**Sample (24)** and **Scale (~124)** across 4 boards with 14 cross-board dependencies).

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

### Build & Unit Tests

```bash
npm run build
npx ng test --watch=false
```

---

## Connecting to Live Azure DevOps (Entra ID SSO, £0 Hosting)

The app uses a **two-layer config design** so you never have to redeploy when projects are added, renamed, or deleted:

1. **Static org plumbing (`public/app-config.json`, gitignored)** — set once per org deployment (`orgUrl`, Entra `tenantId`/`clientId`, and optional `defaultProjects`).
2. **Dynamic in-app Project Picker** — once signed in via Entra ID, the app calls `GET {orgUrl}/_apis/projects?api-version=7.1` so users automatically see every project they have permission to access. Selected projects persist to `localStorage` and sync to `?projects=ProjA,ProjB` in the URL for Teams sharing.

### Step 1: Create a Single-Tenant Entra ID App Registration (~2 mins)
1. In **Microsoft Entra ID → App registrations → New registration**:
   - **Supported account types**: *Accounts in this organizational directory only (Single tenant)*
   - **Redirect URI**: Platform = **Single-page application (SPA)**
     - Local testing: `http://localhost:4200`
     - Azure deployment: `https://<your-swa-hostname>.azurestaticapps.net`
2. Under **API permissions → Add a permission → Azure DevOps**:
   - Choose **Delegated permissions** → tick **`user_impersonation`** (`499b84ac-1321-427f-aa17-267ca6975798/user_impersonation`).
   - No client secret is needed (MSAL uses Auth Code + PKCE in the browser).

### Step 2: Configure Locally
```bash
cp public/app-config.example.json public/app-config.json
```

Edit `public/app-config.json` (gitignored so org IDs never enter source control):

```json
{
  "orgUrl": "https://dev.azure.com/your-org",
  "orgName": "your-org",
  "projects": [
    { "name": "ProjectOne" },
    { "name": "ProjectTwo", "areaPaths": ["ProjectTwo\\TeamA"] }
  ],
  "entra": {
    "tenantId": "your-entra-tenant-guid",
    "clientId": "your-spa-client-id"
  }
}
```

Click **Live ADO** in the toolbar to sign in with Entra ID, pick any combination of your org's projects from the **Projects** popover, and explore live work items (including 1-hop cross-board linked items automatically hydrated via ADO REST API v7.1 `workitemsbatch`).

### Step 3: Deploy to Azure Static Web Apps (Free Tier, £0/month)
- `public/staticwebapp.config.json` is pre-configured with SPA fallback routing and security headers.
- Connect the GitHub repo to an **Azure Static Web App (Free)** with app location `/` and output location `dist/ado-forest-visualizer/browser`.
- Generate `public/app-config.json` in your GitHub Actions deploy step from repo secrets/variables before `npm run build` so org IDs stay out of git.

---

## Tech Stack
- **Angular 22** (Standalone components, `OnPush`, Signals, `provideAppInitializer`)
- **TypeScript 6** (strict mode, path aliases)
- **`@azure/msal-browser`** (lazy-loaded PKCE Entra ID auth — keeps initial bundle ~87 kB gzipped)
- **Token-first SCSS** (zero Bootstrap/Tailwind/heavy UI library bloat)
- **Vitest** unit tests
