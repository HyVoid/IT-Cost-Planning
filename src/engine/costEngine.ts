import {makeDimKey, makeFullKey} from './formatters';
import {
  ControlParams,
  CostEngineRow,
  CostEngineSummary,
  FactRow,
} from './types';

export function computeCostEngine(
  factData: FactRow[],
  control: ControlParams,
): CostEngineSummary {
  let totalSourceCost = 0;
  let totalComputedCost = 0;
  let bu27FullYearGovCost = 0;
  let bu27FullYearPnlCost = 0;
  let bu27FullYearPnlCapex = 0;

  const rows: CostEngineRow[] = factData.map((row) => {
    const effectiveFiscalYear =
      control.yearMapping2026To2027 && row.fiscalYear === 2026
        ? 2027
        : row.fiscalYear;

    const dimKey = makeDimKey(row.resourceType, row.country, row.profile);
    const fullKey = makeFullKey(
      row.project,
      row.resourceType,
      row.country,
      row.profile,
    );

    const computedCost = row.pdDays * row.unitRate;
    const capexCost = row.view === 'P&L' ? computedCost * row.capexPct : 0;
    const expensedCost =
      row.view === 'P&L' ? computedCost - capexCost : computedCost;
    const sourceDelta = row.pdCost - computedCost;

    let inPeriodFlag: 0 | 1 = 1;
    if (control.horizon === 'MTD') {
      inPeriodFlag = row.monthNum === control.reportMonth ? 1 : 0;
    } else if (control.horizon === 'YTD') {
      inPeriodFlag = row.monthNum <= control.reportMonth ? 1 : 0;
    }

    totalSourceCost += row.pdCost;
    totalComputedCost += computedCost;

    if (row.scenario === 'BU' && effectiveFiscalYear === 2027) {
      if (row.view === 'Governance') {
        bu27FullYearGovCost += computedCost;
      } else {
        bu27FullYearPnlCost += computedCost;
        bu27FullYearPnlCapex += capexCost;
      }
    }

    return {
      ...row,
      effectiveFiscalYear,
      dimKey,
      fullKey,
      computedCost,
      capexCost,
      expensedCost,
      sourceDelta,
      inPeriodFlag,
    };
  });

  const bu27WeightedCapexPct =
    bu27FullYearPnlCost > 0 ? bu27FullYearPnlCapex / bu27FullYearPnlCost : 0;

  return {
    rows,
    totalSourceCost,
    totalComputedCost,
    sourceReconciliationDelta: totalSourceCost - totalComputedCost,
    bu27FullYearGovCost,
    bu27FullYearPnlCost,
    bu27WeightedCapexPct,
  };
}

export function matchesDimensionFilters(
  row: {project: string; country: string; resourceType: string},
  control: ControlParams,
): boolean {
  if (control.filterProject !== 'ALL' && row.project !== control.filterProject) {
    return false;
  }
  if (control.filterCountry !== 'ALL' && row.country !== control.filterCountry) {
    return false;
  }
  if (
    control.filterResourceType !== 'ALL' &&
    row.resourceType !== control.filterResourceType
  ) {
    return false;
  }
  return true;
}
