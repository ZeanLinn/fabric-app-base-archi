export type ModuleId = 'dashboard' | 'lakehouse' | 'files';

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

/**
 * Single customization point when cloning `fabric-app-base-archi` for a new
 * client project. Toggle modules off (`enabled: false`) or rebrand here without
 * changing authentication, routing, or client bootstrap code.
 */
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
      id: 'files',
      label: 'Files',
      caption: 'OneLake Storage',
      enabled: true,
    },
  ],
};
