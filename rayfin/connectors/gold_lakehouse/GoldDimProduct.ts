import { entity, decimal, int, text, role } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

@role('authenticated', ['read'])
@entity()
export class GoldDimProduct extends Source({
  schema: 'dbo',
  table: 'gold_dimproduct',
  primaryKey: [],
}) {
  @int({ optional: true, column: 'Product_ID' })
  productId?: number;

  @int({ optional: true, column: 'Product_Subcategory_ID' })
  productSubcategoryId?: number;

  @text({ optional: true, column: 'Product_Name', max: 8000 })
  productName?: string;

  @text({ optional: true, column: 'Color', max: 8000 })
  color?: string;

  @text({ optional: true, column: 'Size', max: 8000 })
  size?: string;

  @decimal({
    optional: true,
    column: 'Standard_Cost',
    precision: 18,
    scale: 2,
  })
  standardCost?: number;

  @decimal({ optional: true, column: 'List_Price', precision: 18, scale: 2 })
  listPrice?: number;
}
