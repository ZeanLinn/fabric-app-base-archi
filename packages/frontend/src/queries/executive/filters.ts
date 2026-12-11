import { insertInteractionFilters } from '@/lib/query-factory';

export interface ExecutiveFilterParams {
  years?: readonly number[];
  territoryGroups?: readonly string[];
}

function escapeDaxString(value: string): string {
  return value.replace(/"/g, '""');
}

export function buildExecutiveDaxFilters(
  params: ExecutiveFilterParams
): string[] {
  const filters: string[] = [];

  const validYears = (params.years ?? []).filter(
    (y) => Number.isInteger(y) && y >= 1900 && y <= 2100
  );
  if (validYears.length > 0) {
    filters.push(`TREATAS({${validYears.join(', ')}}, 'gold_dimdate'[Year])`);
  }

  const validGroups = (params.territoryGroups ?? [])
    .map((g) => g.trim())
    .filter((g) => g.length > 0);
  if (validGroups.length > 0) {
    const literals = validGroups
      .map((g) => `"${escapeDaxString(g)}"`)
      .join(', ');
    filters.push(
      `TREATAS({${literals}}, 'gold_dimsalesterritory'[Territory_Group])`
    );
  }

  return filters;
}

export function applyExecutiveFilters(
  template: string,
  params: ExecutiveFilterParams
): string {
  return insertInteractionFilters(
    template,
    buildExecutiveDaxFilters(params),
    '/*FILTERS*/',
    'beforeMeasures'
  );
}
