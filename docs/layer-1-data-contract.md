# Layer 1 — OneLake Data & Connector Contract

This document defines the reusable **Layer 1** data connectivity foundation for this Fabric App baseline. Analytical data remains in OneLake (zero duplication), and application code references only logical connector aliases rather than Fabric GUIDs.

## Registered OneLake Connectors

| Logical Alias | Connector Type | Source Workspace | Source Item | Auth Mode | Operations | Runtime Pattern |
| --- | --- | --- | --- | --- | --- | --- |
| `master_model` | `fabric-semanticmodel` | `BIMDemo` (`11315416-7e83-4dc4-8590-4d6c6033ab94`) | `master_semantic_model` (`9b3cb3e7-5087-45df-9d6e-db7ad3934da6`) | `delegated` | `executeQuery` | DAX queries via `analytics` pack (`useSemanticModelQuery`) |
| `gold_lakehouse` | `fabric-sqlanalytics` | `BIMDemo` (`11315416-7e83-4dc4-8590-4d6c6033ab94`) | `LH_Gold` SQL Endpoint (`8306636c-9e5a-41d9-8387-c49076cd84d2`) | `delegated` | `read` | Read-only GraphQL entities via `client.connectors.gold_lakehouse` |

### Security & Governance Posture
- **Delegated authentication (`auth.type: delegated`)** is enforced on both connectors so every query runs under the signed-in Microsoft Entra ID user and honors per-user Fabric/OneLake permissions and Power BI RLS.
- **Read-only analytical boundary:** `gold_lakehouse` is scoped to `operations: ['read']` and `@role('authenticated', ['read'])`. No analytical Gold tables are mutated by the app.
- **No local PC data storage:** Local files hold source code and git-ignored schema discovery metadata only. In production, the app runs entirely on managed Microsoft Fabric infrastructure (no dedicated VM).

## Verified `LH_Gold` Schema (`gold_lakehouse`)

Live schema discovery (`rayfin/connectors/gold_lakehouse/metadata.json`) returned **14 tables** under `dbo`:

### Wired Core Star-Schema Entities (5 entities generated in `rayfin/connectors/gold_lakehouse/`)
1. `GoldFactInternetSales` (`dbo.gold_factinternetsales`) — Sales order lines (`Sales_Order_Number`, `Sales_Order_Line_Number`, `Customer_ID`, `Product_ID`, `Order_Date_Key`, `Promotion_ID`, `Sales_Territory_ID`, `Order_Quantity`, `Unit_Price`, `Sales_Amount`, `Total_Product_Cost`, `Tax_Amount`, `Freight_Amount`). Verified live read via `connector inspect`.
2. `GoldDimDate` (`dbo.gold_dimdate`) — Calendar attributes (`Date_Key`, `Full_Date`, `Day_Name`, `Month_Name`, `Quarter`, `Year`).
3. `GoldDimCustomer` (`dbo.gold_dimcustomer`) — Customer demographics & geography (`Customer_ID`, `Customer_Name`, `City`, `Country`, `Yearly_Income`, `Education`, `Occupation`).
4. `GoldDimProduct` (`dbo.gold_dimproduct`) — Product catalog (`Product_ID`, `Product_Name`, `Color`, `Size`, `Standard_Cost`, `List_Price`).
5. `GoldDimSalesTerritory` (`dbo.gold_dimsalesterritory`) — Territory hierarchy (`Sales_Territory_ID`, `Region`, `Country`, `Territory_Group`).

### Additional Discovered Tables Available On Demand (9 tables in `metadata.json`)
- Dimensions: `gold_dimemployee`, `gold_dimgeography`, `gold_dimproductcategory`, `gold_dimproductsubcategory`, `gold_dimpromotion`, `gold_dimreseller`
- Facts: `gold_factproductinventory`, `gold_factresellersales`, `gold_factsalesquota`

### Known Lakehouse Metadata Notes (Expected Behavior)
- Fabric Lakehouse SQL Analytics endpoints do not expose primary key or foreign key catalog constraints in `INFORMATION_SCHEMA`.
- Per the Rayfin Category A contract, all 5 generated entities are **keyless (`primaryKey: []`)** and **relationship-free** (`@one`/`@many` omitted). No keys or relationships were inferred or synthesized.

## Reusing This Layer for a New Client or Environment (Dev → UAT → Prod)

1. Discover target workspace items:
   ```bash
   npx rayfin connector search "<name>" --type fabric-semanticmodel --all-workspaces --json
   npx rayfin connector search "<name>" --type fabric-sqlanalytics --all-workspaces --json
   ```
2. Update or re-register the connector under the **same logical alias** (`master_model`, `gold_lakehouse`) with `--auth delegated` so frontend code does not change:
   ```bash
   npx rayfin connector add --type fabric-semanticmodel --workspace-id <ws> --item-id <item> --name master_model --auth delegated --yes
   npx rayfin connector add --type fabric-sqlanalytics --workspace-id <ws> --item-id <item> --name gold_lakehouse --auth delegated --operations read --yes
   ```
3. Regenerate entity files in `rayfin/connectors/gold_lakehouse/` from the refreshed `metadata.json` when table schemas differ.
4. Run `npm run typecheck`, `npm run build`, `npm run lint`, and `npm test` before promoting with `npx rayfin up --workspace <target-workspace>`.
