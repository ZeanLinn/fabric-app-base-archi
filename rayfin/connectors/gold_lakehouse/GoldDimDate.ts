import { entity, date, int, text, role } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

@role('authenticated', ['read'])
@entity()
export class GoldDimDate extends Source({
  schema: 'dbo',
  table: 'gold_dimdate',
  primaryKey: [],
}) {
  @int({ optional: true, column: 'Date_Key' })
  dateKey?: number;

  @date({ optional: true, column: 'Full_Date' })
  fullDate?: Date;

  @text({ optional: true, column: 'Day_Name', max: 8000 })
  dayName?: string;

  @int({ optional: true, column: 'Day_Of_Month' })
  dayOfMonth?: number;

  @text({ optional: true, column: 'Month_Name', max: 8000 })
  monthName?: string;

  @int({ optional: true, column: 'Month_Of_Year' })
  monthOfYear?: number;

  @int({ optional: true, column: 'Quarter' })
  quarter?: number;

  @int({ optional: true, column: 'Year' })
  year?: number;
}
