# Changelog

All notable changes to **ADO Forest Viewer** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0]

### Added
- **Multi-Board Swimlane Forest (Graph View)**: Visualises multi-project Azure DevOps backlogs as `Epic → Feature → Story` swimlanes grouped by Board / Area Path, with vertical dashed tier guides, drag-to-pan, `Ctrl + scroll` zoom, Fit-to-width, per-node/per-lane collapsing, and tier-depth presets (`Epics | Features | All`).
- **Cross-Board Dependencies & Lineage Focus**: Non-clipping cross-board dependency arcs (`Depends On`, `Related`, `Cross-Board Parent`) with dynamic right-gutter routing and lineage focus highlighting on card selection.
- **Collapsible Tree List View**: Responsive desktop and mobile hierarchical list sharing the same tier-depth controls (`Epics | Features | All`), progress rollups, and clickable cross-board dependency jump chips.
- **Rich Inspector Drawer**: Displays sanitised rich-HTML Descriptions and Acceptance Criteria, progress rollups, clickable incoming/outgoing links (auto-panning to targets), and one-click **Open in ADO** deep links.
- **Backlog Pruning & Hygiene Diagnostics**: Summary popover with one-click filter counts for Totals by Tier (`Epics`, `Features`, `Stories`), Orphans by Tier (`Orphan Features`, `Orphan Stories`), Skipped Tier Parents, Empty Parents (No Children), Missing Acceptance Criteria (Stories), Blocked / At Risk items, and Cross-Board Dependencies.
- **Stakeholder Mode & URL State Sync**: Hides technical `#ID`s, tags, and internal health flags for business walkthroughs, and synchronises view mode, dataset, filters, selected item, and live project selection to the URL query string.
- **Live Azure DevOps Integration (Entra ID SSO)**: Lazy-loaded `@azure/msal-browser` PKCE authentication using delegated `vso.work` (`user_impersonation`), dynamic project discovery via ADO REST API v7.1, separate Epic/Feature vs Story WIQL queries, and 1-hop cross-board hydration via `workitemsbatch`.
- **Azure Static Web Apps Support & Offline Datasets**: Includes `public/staticwebapp.config.json` for zero-backend SPA hosting, plus fictional **Sample (24)** and **Scale (~124)** datasets for offline evaluation.
