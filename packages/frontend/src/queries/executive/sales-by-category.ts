import type { VisualizationSpec } from '@microsoft/fabric-visuals';

import type { DataQuery } from '@/lib/query-factory';
import type { ColumnMetadataMap } from '@/lib/to-data-table';

import {
  applyExecutiveFilters,
  type ExecutiveFilterParams,
} from './filters';
import { MASTER_MODEL_CONNECTION } from './kpi-summary';
import salesByCategoryDax from './sales-by-category.dax?raw';
import salesByCategorySpecJson from './sales-by-category.json';

export const salesByCategorySpec =
  salesByCategorySpecJson as unknown as VisualizationSpec;

export const salesByCategoryColumnMetadata: ColumnMetadataMap = {
  'gold_dimproductcategory[Category_Name]': {
    name: 'categoryName',
    displayName: 'Category',
  },
  '[Internet Sales]': {
    name: 'internetSales',
    displayName: 'Internet Sales',
    format: '$#,##0',
  },
  '[Gross Profit]': {
    name: 'grossProfit',
    displayName: 'Gross Profit',
    format: '$#,##0',
  },
  '[Gross Margin Pct]': {
    name: 'grossMarginPct',
    displayName: 'Gross Margin',
    format: '0.0%',
  },
  '[Order Quantity]': {
    name: 'orderQuantity',
    displayName: 'Units Sold',
    format: '#,##0',
  },
};

export function createSalesByCategoryQuery(
  params: ExecutiveFilterParams = {}
): DataQuery {
  return {
    connection: MASTER_MODEL_CONNECTION,
    query: applyExecutiveFilters(salesByCategoryDax, params),
    columnMetadata: salesByCategoryColumnMetadata,
  };
}
