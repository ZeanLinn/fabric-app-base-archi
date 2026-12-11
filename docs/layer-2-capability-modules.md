# Layer 2 — Plug-in Capability Modules

This document explains how **Layer 2** composes modular Fabric App capability packs over the **Layer 1** OneLake data foundation so each client project enables only what it needs.

## Active Capability Packs in This Baseline

| Module | Capability Packs | Data Source | Frontend Entry Point |
| --- | --- | --- | --- |
| **Executive Dashboard** | `connectors`, `analytics`, `visuals` | `master_model` (`BIMDemo / master_semantic_model`) via DAX | `packages/frontend/src/components/modules/executive-dashboard.module.tsx` |
| **Gold Lakehouse Explorer** | `connectors`, `visuals` | `gold_lakehouse` (`BIMDemo / LH_Gold`) via read-only GraphQL | `packages/frontend/src/components/modules/gold-lakehouse.module.tsx` |
| **Files (Attachments Vault)** | `storage` | OneLake-backed `Attachment` folder (owner-scoped `@role`) | `packages/frontend/src/components/modules/attachments-vault.module.tsx` |

## Query & Visual Architecture (Module A — Executive Dashboard)

All DAX queries and Vega-Lite chart specifications live cleanly under `packages/frontend/src/queries/executive/`:

1. **Authoring & Verification Rule:** Every `.dax` file is grounded in the cached semantic-model schema (`.schema/models/<id>/model.sqlite` via `fabric-app-semantic-model-tools query-schema`) and verified against the live model with `run-dax-query` before wiring UI components.
2. **Dynamic Slicers (`DropdownSlicer`):** Calendar Year (`gold_dimdate[Year]`) and Territory Group (`gold_dimsalesterritory[Territory_Group]`) generate safe `TREATAS` filter clauses injected at the `/*FILTERS*/` marker via `insertInteractionFilters`.
3. **Visual Specs (`VegaVisual` + `KpiCard`):**
   - `kpi-summary.dax` → 4 `KpiCard` metrics (`Internet Sales`, `Gross Profit`, `Gross Margin`, `Orders`).
   - `sales-by-month.dax` + `sales-by-month.json` → chronological area/line revenue trend.
   - `sales-by-region.dax` + `sales-by-region.json` → ranked horizontal bar chart by country & territory group.
   - `sales-by-category.dax` + `sales-by-category.json` → ranked horizontal bar chart by product category.
4. **Offline Visual Validation:** `npm run validate:visual` validates every `.json` Vega-Lite spec against the official Vega-Lite JSON schema.

## Direct Lakehouse GraphQL Pattern (Module B — Gold Lakehouse)

`packages/frontend/src/services/gold-lakehouse.service.ts` demonstrates direct read-only table querying over a Fabric Lakehouse SQL Analytics endpoint using explicit `.select([...])` projections (required by Category A query chains) and renders results directly into `@microsoft/fabric-datagrid`'s virtualized `<DataGrid />`.

## Plug-in Extensions Deferred for Future Projects

Add these serially on demand when a client engagement requires them:

| Future Need | Command | Notes |
| --- | --- | --- |
| **App-owned write-back / approvals** | `npm run pack:add -- data-modeling` | Adds `@entity()` + `@role()` tables in managed SQL DB in Fabric |
| **Natural-language Q&A over Power BI** | `npx rayfin connector add --type fabriciqmcp` | Uses delegated Entra auth over published semantic models |
| **Published Fabric Data Agent / External APIs** | `npm run pack:add -- functions` | Uses `packages/functions` with `ctx.Tokens.Fabric` or `ctx.getSecret()` |
