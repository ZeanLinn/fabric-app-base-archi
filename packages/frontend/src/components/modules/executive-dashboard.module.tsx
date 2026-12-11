import { DropdownSlicer } from '@microsoft/fabric-slicers';
import { KpiCard, useCssTheme, VegaVisual } from '@microsoft/fabric-visuals';
import type {
  DataTable,
  InteractionEvent,
} from '@microsoft/fabric-visuals-core';
import { AlertCircle, FilterX, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';
import { toDataTable } from '@/lib/to-data-table';
import {
  createKpiSummaryQuery,
  createSalesByCategoryQuery,
  createSalesByMonthQuery,
  createSalesByRegionQuery,
  salesByCategorySpec,
  salesByMonthSpec,
  salesByRegionSpec,
  toMonthlyChartTable,
} from '@/queries/executive';

function extractSelectedValues(
  events: readonly InteractionEvent[]
): unknown[] {
  const latest = events[events.length - 1];
  if (!latest || latest.action === 'clear') return [];
  if (latest.action !== 'select') return [];

  const values: unknown[] = [];
  for (const selection of latest.selections) {
    for (const predicate of selection.predicates) {
      if (predicate.type === 'set') {
        for (const item of predicate.values) {
          if (item.kind === 'value') {
            values.push(item.value);
          }
        }
      }
    }
  }
  return values;
}

function getMetricCell(
  table: DataTable | undefined,
  columnName: string
): { value: number | null; format?: string } {
  if (!table || table.rows.length === 0) {
    return { value: null };
  }
  const idx = table.columns.findIndex((c) => c.name === columnName);
  if (idx === -1) return { value: null };
  const raw = table.rows[0][idx];
  return {
    value: typeof raw === 'number' && Number.isFinite(raw) ? raw : null,
    format: table.columns[idx].format,
  };
}

function QueryErrorPanel({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-300 rounded-2xl border border-destructive/40 bg-card p-600 text-center"
    >
      <AlertCircle className="icon-size-400 text-destructive" aria-hidden="true" />
      <div className="max-w-md">
        <p className="font-heading text-400 font-semibold text-foreground">
          {title}
        </p>
        <p className="mt-100 text-300 text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-400 py-200 text-300 font-medium text-secondary-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw className="icon-size-200" aria-hidden="true" />
        Retry query
      </button>
    </div>
  );
}

export function ExecutiveDashboardModule() {
  const theme = useCssTheme();

  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedTerritoryGroups, setSelectedTerritoryGroups] = useState<
    string[]
  >([]);

  const filterParams = useMemo(
    () => ({
      years: selectedYears,
      territoryGroups: selectedTerritoryGroups,
    }),
    [selectedYears, selectedTerritoryGroups]
  );

  // Unfiltered baselines supply stable slicer option lists.
  const unfilteredMonthDef = useMemo(() => createSalesByMonthQuery({}), []);
  const unfilteredRegionDef = useMemo(() => createSalesByRegionQuery({}), []);

  const unfilteredMonthRes = useSemanticModelQuery({
    connection: unfilteredMonthDef.connection,
    query: unfilteredMonthDef.query,
  });
  const unfilteredRegionRes = useSemanticModelQuery({
    connection: unfilteredRegionDef.connection,
    query: unfilteredRegionDef.query,
  });

  // Filtered visual queries.
  const kpiDef = useMemo(
    () => createKpiSummaryQuery(filterParams),
    [filterParams]
  );
  const monthDef = useMemo(
    () => createSalesByMonthQuery(filterParams),
    [filterParams]
  );
  const regionDef = useMemo(
    () => createSalesByRegionQuery(filterParams),
    [filterParams]
  );
  const categoryDef = useMemo(
    () => createSalesByCategoryQuery(filterParams),
    [filterParams]
  );

  const kpiRes = useSemanticModelQuery({
    connection: kpiDef.connection,
    query: kpiDef.query,
  });
  const monthRes = useSemanticModelQuery({
    connection: monthDef.connection,
    query: monthDef.query,
  });
  const regionRes = useSemanticModelQuery({
    connection: regionDef.connection,
    query: regionDef.query,
  });
  const categoryRes = useSemanticModelQuery({
    connection: categoryDef.connection,
    query: categoryDef.query,
  });

  const availableYears = useMemo<number[]>(() => {
    if (unfilteredMonthRes.data?.status !== 'success') return [];
    const table = toDataTable(
      unfilteredMonthRes.data.table,
      unfilteredMonthDef.columnMetadata
    );
    const yearIdx = table.columns.findIndex((c) => c.name === 'year');
    if (yearIdx === -1) return [];
    const unique = new Set<number>();
    for (const row of table.rows) {
      const val = Number(row[yearIdx]);
      if (Number.isInteger(val)) unique.add(val);
    }
    return [...unique].sort((a, b) => a - b);
  }, [unfilteredMonthRes.data, unfilteredMonthDef.columnMetadata]);

  const availableTerritoryGroups = useMemo<string[]>(() => {
    if (unfilteredRegionRes.data?.status !== 'success') return [];
    const table = toDataTable(
      unfilteredRegionRes.data.table,
      unfilteredRegionDef.columnMetadata
    );
    const groupIdx = table.columns.findIndex(
      (c) => c.name === 'territoryGroup'
    );
    if (groupIdx === -1) return [];
    const unique = new Set<string>();
    for (const row of table.rows) {
      const val = String(row[groupIdx] ?? '').trim();
      if (val) unique.add(val);
    }
    return [...unique].sort();
  }, [unfilteredRegionRes.data, unfilteredRegionDef.columnMetadata]);

  const kpiTable = useMemo(() => {
    if (kpiRes.data?.status !== 'success') return undefined;
    return toDataTable(kpiRes.data.table, kpiDef.columnMetadata);
  }, [kpiRes.data, kpiDef.columnMetadata]);

  const monthlyTable = useMemo(() => {
    if (monthRes.data?.status !== 'success') return undefined;
    return toMonthlyChartTable(monthRes.data.table);
  }, [monthRes.data]);

  const regionTable = useMemo(() => {
    if (regionRes.data?.status !== 'success') return undefined;
    return toDataTable(regionRes.data.table, regionDef.columnMetadata);
  }, [regionRes.data, regionDef.columnMetadata]);

  const categoryTable = useMemo(() => {
    if (categoryRes.data?.status !== 'success') return undefined;
    return toDataTable(categoryRes.data.table, categoryDef.columnMetadata);
  }, [categoryRes.data, categoryDef.columnMetadata]);

  const salesMetric = getMetricCell(kpiTable, 'internetSales');
  const profitMetric = getMetricCell(kpiTable, 'grossProfit');
  const marginMetric = getMetricCell(kpiTable, 'grossMarginPct');
  const ordersMetric = getMetricCell(kpiTable, 'orderCount');
  const unitsMetric = getMetricCell(kpiTable, 'orderQuantity');

  const hasActiveFilters =
    selectedYears.length > 0 || selectedTerritoryGroups.length > 0;

  const isAnyLoading =
    kpiRes.isLoading ||
    monthRes.isLoading ||
    regionRes.isLoading ||
    categoryRes.isLoading;

  const handleRefreshAll = () => {
    void kpiRes.refetch();
    void monthRes.refetch();
    void regionRes.refetch();
    void categoryRes.refetch();
  };

  return (
    <div className="flex flex-col gap-500">
      {/* Filter & context bar */}
      <section className="flex flex-wrap items-center justify-between gap-300 rounded-2xl border border-border bg-card px-400 py-300">
        <div className="flex flex-wrap items-center gap-300">
          <div className="w-44">
            <DropdownSlicer
              data={availableYears}
              column="year"
              title="Calendar Year"
              theme={theme}
              selection={selectedYears.length === 0 ? null : selectedYears}
              displayOptions={{ showSearch: false }}
              onInteraction={(events) => {
                const next = extractSelectedValues(events)
                  .map((v) => Number(v))
                  .filter((n) => Number.isInteger(n));
                setSelectedYears(next);
              }}
            />
          </div>

          <div className="w-52">
            <DropdownSlicer
              data={availableTerritoryGroups}
              column="territoryGroup"
              title="Territory Group"
              theme={theme}
              selection={
                selectedTerritoryGroups.length === 0
                  ? null
                  : selectedTerritoryGroups
              }
              displayOptions={{ showSearch: false }}
              onInteraction={(events) => {
                const next = extractSelectedValues(events)
                  .map((v) => String(v))
                  .filter((s) => s.length > 0);
                setSelectedTerritoryGroups(next);
              }}
            />
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSelectedYears([]);
                setSelectedTerritoryGroups([]);
              }}
              className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-300 py-200 text-200 font-medium text-secondary-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FilterX className="icon-size-200" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-300">
          <span className="font-monospace text-200 text-muted-foreground">
            Source: master_model (Direct Lake · Delegated)
          </span>
          <button
            type="button"
            disabled={isAnyLoading}
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200 text-200 font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <RefreshCw
              className={`icon-size-200 ${isAnyLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      {kpiRes.error ? (
        <QueryErrorPanel
          title="Couldn't load KPI summary"
          message={kpiRes.error.message}
          onRetry={() => void kpiRes.refetch()}
        />
      ) : (
        <section className="grid grid-cols-1 gap-400 sm:grid-cols-2 lg:grid-cols-4">
          {kpiRes.isLoading && !kpiTable ? (
            [0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-2xl border border-border bg-card"
              />
            ))
          ) : (
            <>
              <KpiCard
                header={{
                  title: 'Internet Sales',
                  subtitle: 'Total direct revenue',
                }}
                theme={theme}
                callout={{
                  metric: {
                    value: salesMetric.value,
                    format: salesMetric.format,
                  },
                }}
              />
              <KpiCard
                header={{
                  title: 'Gross Profit',
                  subtitle: 'Sales minus product cost',
                }}
                theme={theme}
                callout={{
                  metric: {
                    value: profitMetric.value,
                    format: profitMetric.format,
                  },
                }}
              />
              <KpiCard
                header={{
                  title: 'Gross Margin',
                  subtitle: 'Profitability ratio',
                }}
                theme={theme}
                callout={{
                  metric: {
                    value: marginMetric.value,
                    format: marginMetric.format,
                  },
                }}
              />
              <KpiCard
                header={{
                  title: 'Orders',
                  subtitle:
                    unitsMetric.value !== null
                      ? `${unitsMetric.value.toLocaleString()} units sold`
                      : 'Distinct order count',
                }}
                theme={theme}
                callout={{
                  metric: {
                    value: ordersMetric.value,
                    format: ordersMetric.format,
                  },
                }}
              />
            </>
          )}
        </section>
      )}

      {/* Primary trend visual */}
      <section className="grid grid-cols-1 gap-400 lg:grid-cols-2">
        <div className="lg:col-span-2">
          {monthRes.error ? (
            <QueryErrorPanel
              title="Couldn't load monthly sales trend"
              message={monthRes.error.message}
              onRetry={() => void monthRes.refetch()}
            />
          ) : monthRes.isLoading && !monthlyTable ? (
            <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
          ) : monthlyTable ? (
            <VegaVisual
              spec={salesByMonthSpec}
              data={monthlyTable}
              theme={theme}
              style={{ height: 340 }}
              header={{
                title: 'Monthly Internet Sales Trend',
                subtitle: 'Chronological revenue across gold_dimdate',
              }}
            />
          ) : null}
        </div>

        {/* Regional breakdown */}
        <div>
          {regionRes.error ? (
            <QueryErrorPanel
              title="Couldn't load regional sales"
              message={regionRes.error.message}
              onRetry={() => void regionRes.refetch()}
            />
          ) : regionRes.isLoading && !regionTable ? (
            <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
          ) : regionTable ? (
            <VegaVisual
              spec={salesByRegionSpec}
              data={regionTable}
              theme={theme}
              style={{ height: 320 }}
              header={{
                title: 'Sales by Country & Territory Group',
                subtitle: 'Ranked by Internet Sales',
              }}
            />
          ) : null}
        </div>

        {/* Product category breakdown */}
        <div>
          {categoryRes.error ? (
            <QueryErrorPanel
              title="Couldn't load category performance"
              message={categoryRes.error.message}
              onRetry={() => void categoryRes.refetch()}
            />
          ) : categoryRes.isLoading && !categoryTable ? (
            <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
          ) : categoryTable ? (
            <VegaVisual
              spec={salesByCategorySpec}
              data={categoryTable}
              theme={theme}
              style={{ height: 320 }}
              header={{
                title: 'Sales by Product Category',
                subtitle: 'Hover for gross margin & unit volume',
              }}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
