import { entity, decimal, int, text, role } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

@role('authenticated', ['read'])
@entity()
export class GoldFactInternetSales extends Source({
  schema: 'dbo',
  table: 'gold_factinternetsales',
  primaryKey: [],
}) {
  @text({ optional: true, column: 'Sales_Order_Number', max: 8000 })
  salesOrderNumber?: string;

  @int({ optional: true, column: 'Sales_Order_Line_Number' })
  salesOrderLineNumber?: number;

  @int({ optional: true, column: 'Customer_ID' })
  customerId?: number;

  @int({ optional: true, column: 'Product_ID' })
  productId?: number;

  @int({ optional: true, column: 'Order_Date_Key' })
  orderDateKey?: number;

  @int({ optional: true, column: 'Promotion_ID' })
  promotionId?: number;

  @int({ optional: true, column: 'Sales_Territory_ID' })
  salesTerritoryId?: number;

  @int({ optional: true, column: 'Order_Quantity' })
  orderQuantity?: number;

  @decimal({ optional: true, column: 'Unit_Price', precision: 18, scale: 2 })
  unitPrice?: number;

  @decimal({ optional: true, column: 'Sales_Amount', precision: 18, scale: 2 })
  salesAmount?: number;

  @decimal({
    optional: true,
    column: 'Total_Product_Cost',
    precision: 18,
    scale: 2,
  })
  totalProductCost?: number;

  @decimal({ optional: true, column: 'Tax_Amount', precision: 18, scale: 2 })
  taxAmount?: number;

  @decimal({
    optional: true,
    column: 'Freight_Amount',
    precision: 18,
    scale: 2,
  })
  freightAmount?: number;
}
