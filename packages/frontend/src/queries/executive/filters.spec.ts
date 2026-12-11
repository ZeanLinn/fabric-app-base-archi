import { describe, expect, it } from 'vitest';

import {
  applyExecutiveFilters,
  buildExecutiveDaxFilters,
} from './filters';
import { toMonthlyChartTable } from './sales-by-month';

describe('executive DAX filters and transformers', () => {
  it('returns no filters when selections are empty', () => {
    expect(buildExecutiveDaxFilters({})).toEqual([]);
  });

  it('builds safe TREATAS filters for valid years and territory groups', () => {
    const filters = buildExecutiveDaxFilters({
      years: [2012, 2013],
      territoryGroups: ['Europe', 'North "America"'],
    });

    expect(filters).toEqual([
      "TREATAS({2012, 2013}, 'gold_dimdate'[Year])",
      'TREATAS({"Europe", "North ""America"""}, \'gold_dimsalesterritory\'[Territory_Group])',
    ]);
  });

  it('injects filters at the /*FILTERS*/ marker cleanly', () => {
    const template = `EVALUATE\nSUMMARIZECOLUMNS(\n    /*FILTERS*/\n    "Sales", SUM('f'[Amount])\n)`;
    const filtered = applyExecutiveFilters(template, { years: [2013] });
    expect(filtered).toContain("TREATAS({2013}, 'gold_dimdate'[Year]),");
    expect(filtered).not.toContain('/*FILTERS*/');
  });

  it('enriches monthly query results with ISO period and periodLabel columns', () => {
    const table = toMonthlyChartTable({
      columns: [
        { name: 'gold_dimdate[Year]' },
        { name: 'gold_dimdate[Month_Of_Year]' },
        { name: 'gold_dimdate[Month_Name]' },
        { name: '[Internet Sales]' },
      ],
      rows: [[2013, 4, 'April', 125000]],
    });

    expect(table.columns.map((c) => c.name)).toEqual([
      'year',
      'monthOfYear',
      'monthName',
      'internetSales',
      'period',
      'periodLabel',
    ]);
    expect(table.rows[0]).toEqual([
      2013,
      4,
      'April',
      125000,
      '2013-04-01',
      'April 2013',
    ]);
  });
});
