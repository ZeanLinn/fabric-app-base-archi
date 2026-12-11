export type ModuleId = 'dashboard' | 'lakehouse' | 'notes' | 'files';

export interface AppShellModuleConfig {
  id: ModuleId;
  label: string;
  caption: string;
  enabled: boolean;
}

export interface AppShellConfig {
  appName: string;
  subtitle: string;
  authBadge: string;
  defaultModule: ModuleId;
  modules: readonly AppShellModuleConfig[];
}

export const APP_SHELL_CONFIG: AppShellConfig = {
  appName: 'Fabric App Baseline',
  subtitle: 'OneLake Analytics & Operational Shell · Delegated Entra SSO',
  authBadge: 'Delegated Entra SSO · Zero Data Duplication',
  defaultModule: 'dashboard',
  modules: [
    {
      id: 'dashboard',
      label: 'Executive Dashboard',
      caption: 'Semantic Model · DAX',
      enabled: true,
    },
    {
      id: 'lakehouse',
      label: 'Gold Lakehouse',
      caption: 'LH_Gold · GraphQL',
      enabled: true,
    },
    {
      id: 'notes',
      label: 'Executive Notes',
      caption: 'Write-back · SQL DB',
      enabled: true,
    },
    {
      id: 'files',
      label: 'Files',
      caption: 'OneLake Storage',
      enabled: true,
    },
  ],
};
