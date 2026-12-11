import {
  BarChart3,
  Database,
  FolderLock,
  Layers,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';

import {
  APP_SHELL_CONFIG,
  type ModuleId,
} from '@/config/app-shell.config';
import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';

const ExecutiveDashboardModule = lazy(() =>
  import('@/components/modules/executive-dashboard.module').then((m) => ({
    default: m.ExecutiveDashboardModule,
  }))
);

const GoldLakehouseModule = lazy(() =>
  import('@/components/modules/gold-lakehouse.module').then((m) => ({
    default: m.GoldLakehouseModule,
  }))
);

const ExecutiveNotesModule = lazy(() =>
  import('@/components/modules/executive-notes.module').then((m) => ({
    default: m.ExecutiveNotesModule,
  }))
);

const AttachmentsVaultModule = lazy(() =>
  import('@/components/modules/attachments-vault.module').then((m) => ({
    default: m.AttachmentsVaultModule,
  }))
);

const MODULE_ICONS: Record<ModuleId, typeof BarChart3> = {
  dashboard: BarChart3,
  lakehouse: Database,
  notes: MessageSquareText,
  files: FolderLock,
};

function ModuleLoadingFallback() {
  return (
    <div
      className="flex flex-col gap-400"
      aria-busy="true"
      aria-label="Loading module"
    >
      <div className="h-16 animate-pulse rounded-2xl border border-border bg-card" />
      <div className="grid grid-cols-1 gap-400 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-border bg-card"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
    </div>
  );
}

function App() {
  const { isDark, toggleTheme } = useTheme();
  const enabledModules = useMemo(
    () => APP_SHELL_CONFIG.modules.filter((m) => m.enabled),
    []
  );

  const initialTab: ModuleId = enabledModules.some(
    (m) => m.id === APP_SHELL_CONFIG.defaultModule
  )
    ? APP_SHELL_CONFIG.defaultModule
    : (enabledModules[0]?.id ?? 'dashboard');

  const [activeTab, setActiveTab] = useState<ModuleId>(initialTab);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-500 px-400 py-500 sm:px-600">
        <header className="flex flex-wrap items-start justify-between gap-400 border-b border-border pb-400">
          <div className="flex items-start gap-300">
            <div className="mt-100-nudge flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-accent text-accent-foreground">
              <Layers className="icon-size-300" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-heading text-600 leading-600 font-semibold tracking-tight text-foreground">
                {APP_SHELL_CONFIG.appName}
              </h1>
              <p className="mt-100 text-300 leading-300 text-muted-foreground">
                {APP_SHELL_CONFIG.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDark ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex items-center gap-200 rounded-lg border border-border bg-card px-300 py-200 text-200 font-medium text-card-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isDark ? (
              <>
                <Sun className="icon-size-200" aria-hidden="true" />
                Light
              </>
            ) : (
              <>
                <Moon className="icon-size-200" aria-hidden="true" />
                Dark
              </>
            )}
          </button>
        </header>

        {enabledModules.length > 1 ? (
          <nav
            role="tablist"
            aria-label="Baseline capability modules"
            className={cn(
              'grid grid-cols-1 gap-200 sm:grid-cols-2',
              enabledModules.length >= 4
                ? 'lg:grid-cols-4'
                : enabledModules.length === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-2'
            )}
          >
            {enabledModules.map((tab) => {
              const Icon = MODULE_ICONS[tab.id];
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-300 rounded-xl border px-400 py-300 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-card-foreground hover:bg-secondary'
                  )}
                >
                  <Icon className="icon-size-300 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-heading text-300 leading-300 font-semibold">
                      {tab.label}
                    </div>
                    <div
                      className={cn(
                        'mt-100-nudge font-monospace text-200 leading-200',
                        isActive
                          ? 'text-accent-foreground/80'
                          : 'text-muted-foreground'
                      )}
                    >
                      {tab.caption}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        ) : null}

        <main className="flex-1">
          <Suspense fallback={<ModuleLoadingFallback />}>
            {activeTab === 'dashboard' ? <ExecutiveDashboardModule /> : null}
            {activeTab === 'lakehouse' ? <GoldLakehouseModule /> : null}
            {activeTab === 'notes' ? <ExecutiveNotesModule /> : null}
            {activeTab === 'files' ? <AttachmentsVaultModule /> : null}
          </Suspense>
        </main>

        <footer className="mt-400 flex flex-wrap items-center justify-between gap-200 border-t border-border pt-400 text-200 text-muted-foreground">
          <span className="inline-flex items-center gap-200">
            <ShieldCheck
              className="icon-size-200 text-primary"
              aria-hidden="true"
            />
            {APP_SHELL_CONFIG.authBadge}
          </span>
          <span className="font-monospace">
            Managed Microsoft Fabric Runtime · No VM Required
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
