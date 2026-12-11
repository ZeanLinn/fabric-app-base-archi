import type { VisualizationSpec } from '@microsoft/fabric-visuals';

import type { DataQuery } from '@/lib/query-factory';
import type { ColumnMetadataMap } from '@/lib/to-data-table';

import {
  applyExecutiveFilters,
  type ExecutiveFilterParams,
} from './filters';
import { MASTER_MODEL_CONNECTION } from './kpi-summary';
import salesByRegionDax from './sales-by-region.dax?raw';
import salesByRegionSpecJson from './sales-by-region.json';

export const salesByRegionSpec =
  salesByRegionSpecJson as unknown as VisualizationSpec;

export const salesByRegionColumnMetadata: ColumnMetadataMap = {
  'gold_dimsalesterritory[Territory_Group]': {
    name: 'territoryGroup',
    displayName: 'Territory Group',
  },
  'gold_dimsalesterritory[Country]': {
    name: 'country',
    displayName: 'Country',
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
  '[Order Quantity]': {
    name: 'orderQuantity',
    displayName: 'Units Sold',
    format: '#,##0',
  },
};

export function createSalesByRegionQuery(
  params: ExecutiveFilterParams = {}
): DataQuery {
  return {
    connection: MASTER_MODEL_CONNECTION,
    query: applyExecutiveFilters(salesByRegionDax, params),
    columnMetadata: salesByRegionColumnMetadata,
  };
}
