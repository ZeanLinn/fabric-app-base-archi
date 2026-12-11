import type { DataQuery } from '@/lib/query-factory';
import type { ColumnMetadataMap } from '@/lib/to-data-table';

import {
  applyExecutiveFilters,
  type ExecutiveFilterParams,
} from './filters';
import kpiSummaryDax from './kpi-summary.dax?raw';

export const MASTER_MODEL_CONNECTION = 'master_model';

export const kpiSummaryColumnMetadata: ColumnMetadataMap = {
  '[Internet Sales]': {
    name: 'internetSales',
    displayName: 'Internet Sales',
    format: '$#,##0',
  },
  '[Total Cost]': {
    name: 'totalCost',
    displayName: 'Total Cost',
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
  '[Order Count]': {
    name: 'orderCount',
    displayName: 'Orders',
    format: '#,##0',
  },
};

export function createKpiSummaryQuery(
  params: ExecutiveFilterParams = {}
): DataQuery {
  return {
    connection: MASTER_MODEL_CONNECTION,
    query: applyExecutiveFilters(kpiSummaryDax, params),
    columnMetadata: kpiSummaryColumnMetadata,
  };
}
