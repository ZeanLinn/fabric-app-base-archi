import type { VisualizationSpec } from '@microsoft/fabric-visuals';
import type { DataTable } from '@microsoft/fabric-visuals-core';

import type { DataQuery } from '@/lib/query-factory';
import {
  toDataTable,
  type ColumnMetadataMap,
  type QueryTableLike,
} from '@/lib/to-data-table';

import {
  applyExecutiveFilters,
  type ExecutiveFilterParams,
} from './filters';
import { MASTER_MODEL_CONNECTION } from './kpi-summary';
import salesByMonthDax from './sales-by-month.dax?raw';
import salesByMonthSpecJson from './sales-by-month.json';

export const salesByMonthSpec =
  salesByMonthSpecJson as unknown as VisualizationSpec;

export const salesByMonthColumnMetadata: ColumnMetadataMap = {
  'gold_dimdate[Year]': {
    name: 'year',
    displayName: 'Year',
    format: '0',
  },
  'gold_dimdate[Month_Of_Year]': {
    name: 'monthOfYear',
    displayName: 'Month #',
    format: '0',
  },
  'gold_dimdate[Month_Name]': {
    name: 'monthName',
    displayName: 'Month',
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

export function createSalesByMonthQuery(
  params: ExecutiveFilterParams = {}
): DataQuery {
  return {
    connection: MASTER_MODEL_CONNECTION,
    query: applyExecutiveFilters(salesByMonthDax, params),
    columnMetadata: salesByMonthColumnMetadata,
  };
}

/**
 * Enriches the validated monthly DAX table with ISO `period` (YYYY-MM-01) and
 * human-readable `periodLabel` columns for Vega-Lite temporal rendering.
 */
export function toMonthlyChartTable(rawTable: QueryTableLike): DataTable {
  const base = toDataTable(rawTable, salesByMonthColumnMetadata);
  const yearIdx = base.columns.findIndex((c) => c.name === 'year');
  const monthIdx = base.columns.findIndex((c) => c.name === 'monthOfYear');
  const monthNameIdx = base.columns.findIndex((c) => c.name === 'monthName');

  return {
    columns: [
      ...base.columns,
      { name: 'period', displayName: 'Month' },
      { name: 'periodLabel', displayName: 'Period' },
    ],
    rows: base.rows.map((row) => {
      const year = Number(row[yearIdx] ?? 0);
      const month = Number(row[monthIdx] ?? 1);
      const monthName = String(row[monthNameIdx] ?? '');
      const isoPeriod = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;
      const label = monthName ? `${monthName} ${year}` : isoPeriod;
      return [...row, isoPeriod, label];
    }),
  };
}
