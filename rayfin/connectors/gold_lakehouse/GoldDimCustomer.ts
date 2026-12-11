import { entity, date, decimal, int, text, role } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

@role('authenticated', ['read'])
@entity()
export class GoldDimCustomer extends Source({
  schema: 'dbo',
  table: 'gold_dimcustomer',
  primaryKey: [],
}) {
  @int({ optional: true, column: 'Customer_ID' })
  customerId?: number;

  @int({ optional: true, column: 'Geography_ID' })
  geographyId?: number;

  @text({ optional: true, column: 'Customer_Name', max: 8000 })
  customerName?: string;

  @text({ optional: true, column: 'Email', max: 8000 })
  email?: string;

  @date({ optional: true, column: 'Birth_Date' })
  birthDate?: Date;

  @text({ optional: true, column: 'Marital_Status', max: 8000 })
  maritalStatus?: string;

  @text({ optional: true, column: 'Gender', max: 8000 })
  gender?: string;

  @decimal({
    optional: true,
    column: 'Yearly_Income',
    precision: 18,
    scale: 2,
  })
  yearlyIncome?: number;

  @text({ optional: true, column: 'Education', max: 8000 })
  education?: string;

  @text({ optional: true, column: 'Occupation', max: 8000 })
  occupation?: string;

  @text({ optional: true, column: 'House_Owner_Flag', max: 8000 })
  houseOwnerFlag?: string;

  @int({ optional: true, column: 'Number_Cars_Owned' })
  numberCarsOwned?: number;

  @text({ optional: true, column: 'Commute_Distance', max: 8000 })
  commuteDistance?: string;

  @text({ optional: true, column: 'City', max: 8000 })
  city?: string;

  @text({ optional: true, column: 'Country', max: 8000 })
  country?: string;
}
