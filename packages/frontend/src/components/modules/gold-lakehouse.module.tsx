import { DataGrid } from '@microsoft/fabric-datagrid';
import { useCssTheme } from '@microsoft/fabric-visuals';
import type { DataTable } from '@microsoft/fabric-visuals-core';
import { AlertCircle, Database, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { cn } from '@/lib/utils';
import {
  fetchGoldLakehouseTable,
  GOLD_DATASETS,
  type GoldDatasetKey,
} from '@/services/gold-lakehouse.service';

const ROW_LIMITS = [25, 50, 100] as const;

export function GoldLakehouseModule() {
  const theme = useCssTheme();
  const [selectedDataset, setSelectedDataset] =
    useState<GoldDatasetKey>('internetSales');
  const [rowLimit, setRowLimit] = useState<number>(50);
  const [dataTable, setDataTable] = useState<DataTable | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeMeta =
    GOLD_DATASETS.find((d) => d.key === selectedDataset) ?? GOLD_DATASETS[0];

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const next = await fetchGoldLakehouseTable(selectedDataset, rowLimit);
      setDataTable(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to read from gold_lakehouse.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedDataset, rowLimit]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await fetchGoldLakehouseTable(selectedDataset, rowLimit);
        if (cancelled) return;
        setDataTable(next);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to read from gold_lakehouse.'
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDataset, rowLimit]);

  return (
    <div className="flex flex-col gap-400">
      <section className="flex flex-wrap items-center justify-between gap-300 rounded-2xl border border-border bg-card px-400 py-300">
        <div
          role="tablist"
          aria-label="LH_Gold datasets"
          className="flex flex-wrap items-center gap-200"
        >
          {GOLD_DATASETS.map((dataset) => {
            const active = dataset.key === selectedDataset;
            return (
              <button
                key={dataset.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setIsLoading(true);
                  setSelectedDataset(dataset.key);
                }}
                className={cn(
                  'rounded-lg px-300 py-200-nudge text-300 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-muted'
                )}
              >
                {dataset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-300">
          <label className="flex items-center gap-200 text-200 text-muted-foreground">
            <span>Rows</span>
            <select
              value={rowLimit}
              onChange={(event) => {
                setIsLoading(true);
                setRowLimit(Number(event.target.value));
              }}
              className="rounded-lg border border-input bg-background px-200 py-100 text-200 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ROW_LIMITS.map((limit) => (
                <option key={limit} value={limit}>
                  Top {limit}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void reload()}
            className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200-nudge text-200 font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <RefreshCw
              className={cn('icon-size-200', isLoading && 'animate-spin')}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-200 px-100 text-200 text-muted-foreground">
        <span className="inline-flex items-center gap-200">
          <Database className="icon-size-200 text-primary" aria-hidden="true" />
          <code className="font-monospace text-foreground">
            {activeMeta.tableName}
          </code>
          <span>— {activeMeta.description}</span>
        </span>
        <span className="font-monospace">
          Connector: gold_lakehouse (GraphQL · Read-only · Delegated)
        </span>
      </div>

      {isLoading && !dataTable ? (
        <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-card" />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-300 rounded-2xl border border-destructive/40 bg-card px-500 py-800 text-center"
        >
          <AlertCircle
            className="icon-size-500 text-destructive"
            aria-hidden="true"
          />
          <div className="max-w-md">
            <p className="font-heading text-400 font-semibold text-foreground">
              Couldn&apos;t query {activeMeta.tableName}
            </p>
            <p className="mt-100 text-300 text-muted-foreground">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-400 py-200 text-300 font-medium text-secondary-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw className="icon-size-200" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : dataTable ? (
        <div className="h-[460px]">
          <DataGrid
            data={dataTable}
            theme={theme}
            header={{
              title: activeMeta.label,
              subtitle: `${dataTable.rows.length} rows loaded from ${activeMeta.tableName}`,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
