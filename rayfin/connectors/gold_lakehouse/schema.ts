import type { GraphQLBackedConnector } from '@microsoft/rayfin-connector-fabric-graphql';
import type { ConnectorConfig } from '@microsoft/rayfin-connectors';

import { GoldDimCustomer } from './GoldDimCustomer.js';
import { GoldDimDate } from './GoldDimDate.js';
import { GoldDimProduct } from './GoldDimProduct.js';
import { GoldDimSalesTerritory } from './GoldDimSalesTerritory.js';
import { GoldFactInternetSales } from './GoldFactInternetSales.js';

export { GoldDimCustomer } from './GoldDimCustomer.js';
export { GoldDimDate } from './GoldDimDate.js';
export { GoldDimProduct } from './GoldDimProduct.js';
export { GoldDimSalesTerritory } from './GoldDimSalesTerritory.js';
export { GoldFactInternetSales } from './GoldFactInternetSales.js';

export const connectorConfig = {
  connector: 'fabric-sqlanalytics',
  operations: ['read'],
  entities: {
    GoldDimCustomer,
    GoldDimDate,
    GoldDimProduct,
    GoldDimSalesTerritory,
    GoldFactInternetSales,
  },
} as const satisfies ConnectorConfig;

export type GoldLakehouseSchema = GraphQLBackedConnector<
  {
    GoldDimCustomer: typeof GoldDimCustomer;
    GoldDimDate: typeof GoldDimDate;
    GoldDimProduct: typeof GoldDimProduct;
    GoldDimSalesTerritory: typeof GoldDimSalesTerritory;
    GoldFactInternetSales: typeof GoldFactInternetSales;
  },
  typeof connectorConfig
>;
