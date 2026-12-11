import { entity, int, text, role } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

@role('authenticated', ['read'])
@entity()
export class GoldDimSalesTerritory extends Source({
  schema: 'dbo',
  table: 'gold_dimsalesterritory',
  primaryKey: [],
}) {
  @int({ optional: true, column: 'Sales_Territory_ID' })
  salesTerritoryId?: number;

  @text({ optional: true, column: 'Region', max: 8000 })
  region?: string;

  @text({ optional: true, column: 'Country', max: 8000 })
  country?: string;

  @text({ optional: true, column: 'Territory_Group', max: 8000 })
  territoryGroup?: string;
}
