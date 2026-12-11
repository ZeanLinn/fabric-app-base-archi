// #region rayfin:app-owned — copied verbatim by the Rayfin CLI; edit freely.
//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import type {
  ConnectorConfigs,
  ConnectorsRuntime,
} from '@microsoft/rayfin-connectors';
// #endregion rayfin:app-owned

import { fabricIqMcp } from '@microsoft/rayfin-connector-fabric-iq-mcp';
import { fabricSemanticModel } from '@microsoft/rayfin-connector-fabric-semanticmodel';

import {
  connectorConfig as fabricIqConfig,
  type FabricIqSchema as fabricIqSchema,
} from '../../../../rayfin/connectors/fabric_iq/schema';
import {
  connectorConfig as goldLakehouseConfig,
  type GoldLakehouseSchema as goldLakehouseSchema,
} from '../../../../rayfin/connectors/gold_lakehouse/schema';
import {
  connectorConfig as masterModelConfig,
  type MasterModelSchema as masterModelSchema,
} from '../../../../rayfin/connectors/master_model/schema';

export type AppConnectorsSchema = {
  fabric_iq: fabricIqSchema;
  gold_lakehouse: goldLakehouseSchema;
  master_model: masterModelSchema;
};

export const connectorConfigs = {
  fabric_iq: fabricIqConfig,
  gold_lakehouse: goldLakehouseConfig,
  master_model: masterModelConfig,
} satisfies ConnectorConfigs<AppConnectorsSchema>;

export const connectorRuntimes: ConnectorsRuntime = {
  fabric_iq: fabricIqMcp(),
  master_model: fabricSemanticModel(),
};
