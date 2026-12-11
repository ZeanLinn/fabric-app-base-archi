import type { ColumnDef, DataTable } from '@microsoft/fabric-visuals-core';

import { getRayfinClient } from '@/lib/rayfin-client';

export type GoldDatasetKey =
  | 'internetSales'
  | 'products'
  | 'customers'
  | 'territories';

export interface GoldDatasetMeta {
  key: GoldDatasetKey;
  label: string;
  tableName: string;
  description: string;
}

export const GOLD_DATASETS: readonly GoldDatasetMeta[] = [
  {
    key: 'internetSales',
    label: 'Internet Sales',
    tableName: 'dbo.gold_factinternetsales',
    description: 'Order-line retail transactions sorted by highest sales amount.',
  },
  {
    key: 'products',
    label: 'Products',
    tableName: 'dbo.gold_dimproduct',
    description: 'Product catalog with standard cost and list price.',
  },
  {
    key: 'customers',
    label: 'Customers',
    tableName: 'dbo.gold_dimcustomer',
    description: 'Customer dimension with geography and income attributes.',
  },
  {
    key: 'territories',
    label: 'Sales Territories',
    tableName: 'dbo.gold_dimsalesterritory',
    description: 'Sales territory regions, countries, and territory groups.',
  },
] as const;

export async function fetchGoldLakehouseTable(
  dataset: GoldDatasetKey,
  limit = 50
): Promise<DataTable> {
  const client = await getRayfinClient();
  const lakehouse = client.connectors.gold_lakehouse;

  switch (dataset) {
    case 'internetSales': {
      const rows = await lakehouse.GoldFactInternetSales.select([
        'salesOrderNumber',
        'salesOrderLineNumber',
        'orderDateKey',
        'customerId',
        'productId',
        'orderQuantity',
        'unitPrice',
        'salesAmount',
        'totalProductCost',
      ])
        .orderBy({ salesAmount: 'desc' })
        .first(limit)
        .execute();

      const columns: ColumnDef[] = [
        { name: 'salesOrderNumber', displayName: 'Order #' },
        { name: 'salesOrderLineNumber', displayName: 'Line', format: '0' },
        { name: 'orderDateKey', displayName: 'Order Date Key', format: '0' },
        { name: 'customerId', displayName: 'Customer ID', format: '0' },
        { name: 'productId', displayName: 'Product ID', format: '0' },
        { name: 'orderQuantity', displayName: 'Qty', format: '#,##0' },
        { name: 'unitPrice', displayName: 'Unit Price', format: '$#,##0.00' },
        {
          name: 'salesAmount',
          displayName: 'Sales Amount',
          format: '$#,##0.00',
        },
        {
          name: 'totalProductCost',
          displayName: 'Product Cost',
          format: '$#,##0.00',
        },
      ];

      return {
        columns,
        rows: rows.map((r) => [
          r.salesOrderNumber ?? null,
          r.salesOrderLineNumber ?? null,
          r.orderDateKey ?? null,
          r.customerId ?? null,
          r.productId ?? null,
          r.orderQuantity ?? null,
          r.unitPrice ?? null,
          r.salesAmount ?? null,
          r.totalProductCost ?? null,
        ]),
      };
    }

    case 'products': {
      const rows = await lakehouse.GoldDimProduct.select([
        'productId',
        'productName',
        'color',
        'size',
        'standardCost',
        'listPrice',
      ])
        .orderBy({ listPrice: 'desc' })
        .first(limit)
        .execute();

      const columns: ColumnDef[] = [
        { name: 'productId', displayName: 'Product ID', format: '0' },
        { name: 'productName', displayName: 'Product Name' },
        { name: 'color', displayName: 'Color' },
        { name: 'size', displayName: 'Size' },
        {
          name: 'standardCost',
          displayName: 'Standard Cost',
          format: '$#,##0.00',
        },
        { name: 'listPrice', displayName: 'List Price', format: '$#,##0.00' },
      ];

      return {
        columns,
        rows: rows.map((r) => [
          r.productId ?? null,
          r.productName ?? null,
          r.color ?? null,
          r.size ?? null,
          r.standardCost ?? null,
          r.listPrice ?? null,
        ]),
      };
    }

    case 'customers': {
      const rows = await lakehouse.GoldDimCustomer.select([
        'customerId',
        'customerName',
        'city',
        'country',
        'occupation',
        'education',
        'yearlyIncome',
      ])
        .orderBy({ yearlyIncome: 'desc' })
        .first(limit)
        .execute();

      const columns: ColumnDef[] = [
        { name: 'customerId', displayName: 'Customer ID', format: '0' },
        { name: 'customerName', displayName: 'Customer Name' },
        { name: 'city', displayName: 'City' },
        { name: 'country', displayName: 'Country' },
        { name: 'occupation', displayName: 'Occupation' },
        { name: 'education', displayName: 'Education' },
        {
          name: 'yearlyIncome',
          displayName: 'Yearly Income',
          format: '$#,##0',
        },
      ];

      return {
        columns,
        rows: rows.map((r) => [
          r.customerId ?? null,
          r.customerName ?? null,
          r.city ?? null,
          r.country ?? null,
          r.occupation ?? null,
          r.education ?? null,
          r.yearlyIncome ?? null,
        ]),
      };
    }

    case 'territories': {
      const rows = await lakehouse.GoldDimSalesTerritory.select([
        'salesTerritoryId',
        'territoryGroup',
        'country',
        'region',
      ])
        .orderBy({ salesTerritoryId: 'asc' })
        .first(limit)
        .execute();

      const columns: ColumnDef[] = [
        {
          name: 'salesTerritoryId',
          displayName: 'Territory ID',
          format: '0',
        },
        { name: 'territoryGroup', displayName: 'Territory Group' },
        { name: 'country', displayName: 'Country' },
        { name: 'region', displayName: 'Region' },
      ];

      return {
        columns,
        rows: rows.map((r) => [
          r.salesTerritoryId ?? null,
          r.territoryGroup ?? null,
          r.country ?? null,
          r.region ?? null,
        ]),
      };
    }
  }
}
