// @generated — do not edit.

// Connector: fabric_iq (fabriciqmcp)

import type { ConnectorConfig } from '@microsoft/rayfin-connectors';
import type { FabricIqMcp } from '@microsoft/rayfin-connector-fabric-iq-mcp';

/**
 * Typed connector schema for "fabric_iq" (fabriciqmcp).
 * Plug into your AppConnectorsSchema in your RayfinClient setup.
 */
export type FabricIqSchema = FabricIqMcp<'executeQuery'>;

export const connectorConfig = {
  connector: 'fabriciqmcp',
} as const satisfies ConnectorConfig;
