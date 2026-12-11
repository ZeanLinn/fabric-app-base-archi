# Layer 3 — Reusable App Shell, CI/CD & Promotion Runbook

This document explains how to reuse **`fabric-app-base-archi`** across client projects, promote releases safely across **Dev → UAT → Prod** Fabric workspaces, and maintain production-grade repository hygiene.

## 1. Starting a New Client Project From This Baseline

1. **Create a new repository from this template** (or clone it and re-initialize Git for the client repo).
2. **Replace `rayfin/rayfin.yml` from the sanitized starter** (`rayfin/rayfin.template.yml`):
   - Set `id` and `name` for the client app.
   - Keep `services.data.enabled: false` and `services.storage.enabled: false` if the client only needs a read-only OneLake analytics dashboard.
   - Keep `services.auth.fabric.enabled: true`, `password.enabled: false`, and `staticHosting.assetAccess: protected`.
3. **Register the client's OneLake sources** using the same logical aliases (`master_model`, `gold_lakehouse`) with `--auth delegated`:
   ```bash
   npx rayfin login
   npx rayfin connector add --type fabric-semanticmodel --workspace-id <ws> --item-id <sm-id> --name master_model --auth delegated
   npx rayfin connector add --type fabric-sqlanalytics --workspace-id <ws> --item-id <lh-id> --name gold_lakehouse --auth delegated --operations read
   ```
4. **Customize branding & active modules** in one file:
   - `packages/frontend/src/config/app-shell.config.ts` — change `appName`, `subtitle`, `defaultModule`, and toggle `enabled: true | false` per module.
   - `packages/frontend/src/global.css` — update light/dark semantic color tokens (`--color-primary`, `--color-background`, etc.) to match client brand guidelines.
5. **Ground DAX queries in the client's semantic model**:
   - Run `npm run schema:sql -- --sql "SELECT [Name] FROM info_view_tables"` and validate every `.dax` file under `packages/frontend/src/queries/` with `fabric-app-semantic-model-tools run-dax-query`.

## 2. Production Runtime & Hosting Model

- **No dedicated VM required:** Production apps run entirely on Microsoft Fabric managed infrastructure (`App (preview)` item backed by your Fabric capacity).
- **Local PC role:** Your PC only stores Git source code and runs a lightweight Vite preview server (`npm run dev`) pointing at the remote Fabric dev backend.
- **Code splitting:** Each capability module (`dashboard`, `lakehouse`, `files`) is lazy-loaded via `React.lazy` + `Suspense` so initial page loads stay fast.

## 3. Environment Promotion (Dev → UAT → Prod)

| Stage | Target Workspace | Deployment Command | Verification |
| --- | --- | --- | --- |
| **Dev** | `<client>-dev` | `npx rayfin up -n` → `npx rayfin up --workspace <client>-dev --json` | Static CI gates + standalone & portal browser checks |
| **UAT** | `<client>-uat` | Update connector IDs for UAT workspace, set UAT secrets (`npx rayfin secret set`), then `npx rayfin up --workspace <client>-uat --json` | UAT sign-off with delegated Entra user accounts & RLS verification |
| **Prod** | `<client>-prod` | Update connector IDs for Prod workspace, verify `npx rayfin up -n`, then `npx rayfin up --workspace <client>-prod --json` | Confirm `npx rayfin up status`, `storage apply` (if enabled), and signed-in runtime check |

### Repository Hygiene Checklist (Critical for Public & Client Repos)
- Never commit `rayfin/.env`, `rayfin/.env.secrets`, `rayfin/.deployments.json`, `.env.local`, `.schema/`, or `rayfin/connectors/*/metadata.json` (all git-ignored).
- Never store API keys or tokens in `VITE_*` or `RAYFIN_PUBLIC_*` variables; store server-only secrets with `npx rayfin secret set <NAME> --stdin` and read them only inside `packages/functions`.
- Run the exact serial validation sequence (enforced automatically by `.github/workflows/ci.yml`):
  1. `npm run typecheck`
  2. `npm run build`
  3. `npm run lint`
  4. `npm test`
  5. `npm run validate:visual`
