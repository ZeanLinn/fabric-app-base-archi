# Microsoft Fabric Apps — Reusable 3-Layer Baseline Architecture (`fabric-app-base-archi`)

A modular, TypeScript-first **Microsoft Fabric Apps (Rayfin v2.1)** baseline architecture designed to be reused across enterprise analytics and operational app projects — hosted natively inside Microsoft Fabric with **zero dedicated VMs** and **zero analytical data duplication**.

## Architecture Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ LAYER 3: Reusable App Shell, Brand Tokens & CI/CD                       │
│ • AuthGate + Delegated Entra SSO (protected standalone + portal embed)  │
│ • Centralized shell config (`app-shell.config.ts`) + lazy code splitting│
│ • GitHub Actions CI + sanitized `rayfin/rayfin.template.yml`            │
├─────────────────────────────────────────────────────────────────────────┤
│ LAYER 2: Plug-in Capability Modules                                     │
│ • Executive Dashboard (`analytics` + `visuals`: KPIs, VegaVisual, DAX)  │
│ • Gold Lakehouse Explorer (`connectors` + `visuals`: GraphQL DataGrid)  │
│ • Files Vault (`storage`: optional owner-scoped OneLake file uploads)   │
├─────────────────────────────────────────────────────────────────────────┤
│ LAYER 1: OneLake Data Foundation (Zero Duplication)                     │
│ • Power BI Direct Lake Semantic Model (`master_model`, delegated auth)  │
│ • Fabric Lakehouse SQL Endpoint (`gold_lakehouse`, read-only delegated) │
└─────────────────────────────────────────────────────────────────────────┘
```

### Architecture Documentation
- [Layer 1 — OneLake Data & Connector Contract](docs/layer-1-data-contract.md)
- [Layer 2 — Plug-in Capability Modules](docs/layer-2-capability-modules.md)
- [Layer 3 — Reusable App Shell, CI/CD & Promotion Runbook](docs/layer-3-reusable-shell-and-cicd.md)

## Quick Start

### Prerequisites
- **Node.js 20, 22, or 24** (`>=22.13.0` recommended)
- A Microsoft Fabric workspace with Fabric capacity (F-SKU or Trial) and **Fabric Apps (preview)** enabled by your tenant admin

### Local Development
```bash
npm install
npx rayfin login
npm run dev
```

### Validation Gates (Run Serially Before Deploy)
```bash
npm run typecheck
npm run build
npm run lint
npm test
npm run validate:visual
```

### Deploy to Microsoft Fabric
```bash
npx rayfin up -n              # Preview deployment plan (read-only)
npx rayfin up --json          # Deploy runtime, connectors, storage & static bundle
npx rayfin up status          # Verify deployed management endpoint and hosting URL
```

## Adapting for a New Client Project

1. Copy [rayfin/rayfin.template.yml](rayfin/rayfin.template.yml) to `rayfin/rayfin.yml` and set the new project `id` and `name`.
2. Register your client's OneLake sources under logical aliases (`master_model`, `gold_lakehouse`) with `--auth delegated` using `npx rayfin connector add`.
3. Update brand name, subtitle, and enabled module tabs in [app-shell.config.ts](packages/frontend/src/config/app-shell.config.ts) and color tokens in [global.css](packages/frontend/src/global.css).
4. Ground and test your `.dax` queries under `packages/frontend/src/queries/` with `npm run schema:sql` and `fabric-app-semantic-model-tools run-dax-query`.
