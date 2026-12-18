import {matchesDimensionFilters} from './costEngine';
import {makeDimKey} from './formatters';
import {
  ControlParams,
  CostEngineRow,
  DimMasterRow,
  Fc27KeyMonthlyPoint,
  ResourceType,
  VarianceBridgeRow,
  VarianceDrilldownItem,
  VarianceEngineResult,
  ViewMode,
  WaterfallStep,
} from './types';

interface SimplePoint {
  project: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  dimKey: string;
  pd: number;
  cost: number;
  capex: number;
}

interface BridgeCalcCore {
  rows: VarianceBridgeRow[];
  s0: number;
  s1: number;
  s2: number;
  s3: number;
  s4: number;
  s5: number;
  totalBuPd: number;
  totalCompPd: number;
  totalBuCapex: number;
  totalCompCapex: number;
  deltaVolume: number;
  deltaIE: number;
  deltaCountry: number;
  deltaProfile: number;
  deltaRate: number;
  totalVariance: number;
  totalVariancePct: number;
  residual: number;
  unbudgetedDimKeys: string[];
}

function runChainSubstitution(
  buPoints: SimplePoint[],
  compPoints: SimplePoint[],
  dimMasterMap: Map<string, DimMasterRow>,
  view: ViewMode,
): BridgeCalcCore {
  const aggByDim = new Map<
    string,
    {
      resourceType: ResourceType;
      country: string;
      profile: string;
      buPd: number;
      buCost: number;
      compPd: number;
      compCost: number;
    }
  >();

  let totalBuPd = 0;
  let totalBuCost = 0;
  let totalBuCapex = 0;
  let totalCompPd = 0;
  let totalCompCost = 0;
  let totalCompCapex = 0;

  for (const p of buPoints) {
    totalBuPd += p.pd;
    totalBuCost += p.cost;
    totalBuCapex += p.capex;
    const prev = aggByDim.get(p.dimKey) ?? {
      resourceType: p.resourceType,
      country: p.country,
      profile: p.profile,
      buPd: 0,
      buCost: 0,
      compPd: 0,
      compCost: 0,
    };
    prev.buPd += p.pd;
    prev.buCost += p.cost;
    aggByDim.set(p.dimKey, prev);
  }

  for (const p of compPoints) {
    totalCompPd += p.pd;
    totalCompCost += p.cost;
    totalCompCapex += p.capex;
    const prev = aggByDim.get(p.dimKey) ?? {
      resourceType: p.resourceType,
      country: p.country,
      profile: p.profile,
      buPd: 0,
      buCost: 0,
      compPd: 0,
      compCost: 0,
    };
    prev.compPd += p.pd;
    prev.compCost += p.cost;
    aggByDim.set(p.dimKey, prev);
  }

  // Hierarchical BU weighted average rates: Overall -> IE -> (IE, Country) -> Cell
  const buByIe = new Map<string, {pd: number; cost: number}>();
  const buByIeCty = new Map<string, {pd: number; cost: number}>();

  for (const item of aggByDim.values()) {
    const iePrev = buByIe.get(item.resourceType) ?? {pd: 0, cost: 0};
    iePrev.pd += item.buPd;
    iePrev.cost += item.buCost;
    buByIe.set(item.resourceType, iePrev);

    const ctyKey = `${item.resourceType}|${item.country}`;
    const ctyPrev = buByIeCty.get(ctyKey) ?? {pd: 0, cost: 0};
    ctyPrev.pd += item.buPd;
    ctyPrev.cost += item.buCost;
    buByIeCty.set(ctyKey, ctyPrev);
  }

  // Overall BU rate fallback (if totalBuPd === 0, average dimMaster rates)
  let dimMasterAvgRate = 0;
  if (dimMasterMap.size > 0) {
    let sum = 0;
    for (const dm of dimMasterMap.values()) {
      sum += view === 'Governance' ? dm.govStdRate : dm.pnlEffRate;
    }
    dimMasterAvgRate = sum / dimMasterMap.size;
  }
  const overallBuRate =
    totalBuPd > 0 ? totalBuCost / totalBuPd : dimMasterAvgRate;

  const rows: VarianceBridgeRow[] = [];
  const unbudgetedDimKeys: string[] = [];

  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let s5 = 0;

  const sortedEntries = Array.from(aggByDim.entries()).sort(([a], [b]) =>
    a.localeCompare(b),
  );

  for (const [dimKey, item] of sortedEntries) {
    const ieStats = buByIe.get(item.resourceType);
    const rateBuIe =
      ieStats && ieStats.pd > 0 ? ieStats.cost / ieStats.pd : overallBuRate;

    const ctyStats = buByIeCty.get(`${item.resourceType}|${item.country}`);
    const rateBuCty =
      ctyStats && ctyStats.pd > 0 ? ctyStats.cost / ctyStats.pd : rateBuIe;

    let rateBuCell = 0;
    let fallbackTier: VarianceBridgeRow['fallbackTier'] = 'BU_Actual';

    if (item.buPd > 0) {
      rateBuCell = item.buCost / item.buPd;
      fallbackTier = 'BU_Actual';
    } else {
      if (item.compPd > 0) {
        unbudgetedDimKeys.push(dimKey);
      }
      const dm = dimMasterMap.get(dimKey);
      if (dm) {
        rateBuCell = view === 'Governance' ? dm.govStdRate : dm.pnlEffRate;
        fallbackTier = 'RateCard';
      } else if (ctyStats && ctyStats.pd > 0) {
        rateBuCell = rateBuCty;
        fallbackTier = 'Parent_Cty';
      } else if (ieStats && ieStats.pd > 0) {
        rateBuCell = rateBuIe;
        fallbackTier = 'Parent_IE';
      } else {
        rateBuCell = overallBuRate;
        fallbackTier = 'Overall_BU';
      }
    }

    const rowS0 = item.buCost;
    const rowS1 =
      totalBuPd > 0
        ? item.buCost * (totalCompPd / totalBuPd)
        : item.compPd * overallBuRate;
    const rowS2 = item.compPd * rateBuIe;
    const rowS3 = item.compPd * rateBuCty;
    const rowS4 = item.compPd * rateBuCell;
    const rowS5 = item.compCost;

    s0 += rowS0;
    s1 += rowS1;
    s2 += rowS2;
    s3 += rowS3;
    s4 += rowS4;
    s5 += rowS5;

    rows.push({
      dimKey,
      resourceType: item.resourceType,
      country: item.country,
      profile: item.profile,
      buPd: item.buPd,
      buCost: item.buCost,
      compPd: item.compPd,
      compCost: item.compCost,
      rateBuIe,
      rateBuCty,
      rateBuCell,
      fallbackTier,
      s0: rowS0,
      s1: rowS1,
      s2: rowS2,
      s3: rowS3,
      s4: rowS4,
      s5: rowS5,
    });
  }

  const deltaVolume = s1 - s0;
  const deltaIE = s2 - s1;
  const deltaCountry = s3 - s2;
  const deltaProfile = s4 - s3;
  const deltaRate = s5 - s4;
  const totalVariance = s5 - s0;
  const totalVariancePct = s0 > 0 ? totalVariance / s0 : 0;
  const sumFive =
    deltaVolume + deltaIE + deltaCountry + deltaProfile + deltaRate;
  const residual = sumFive - totalVariance;

  return {
    rows,
    s0,
    s1,
    s2,
    s3,
    s4,
    s5,
    totalBuPd,
    totalCompPd,
    totalBuCapex,
    totalCompCapex,
    deltaVolume,
    deltaIE,
    deltaCountry,
    deltaProfile,
    deltaRate,
    totalVariance,
    totalVariancePct,
    residual,
    unbudgetedDimKeys,
  };
}

export function computeVarianceEngine(
  costRows: CostEngineRow[],
  fc27KeyPoints: Fc27KeyMonthlyPoint[],
  control: ControlParams,
  dimMaster: DimMasterRow[],
): VarianceEngineResult {
  const dimMasterMap = new Map<string, DimMasterRow>();
  for (const dm of dimMaster) {
    dimMasterMap.set(makeDimKey(dm.resourceType, dm.country, dm.profile), dm);
  }

  const isFullYear = control.horizon === 'Full Year';
  const comparisonLabel: 'AC27' | 'FC27' = isFullYear ? 'FC27' : 'AC27';

  // Extract filtered BU points
  const buPoints: SimplePoint[] = [];
  for (const r of costRows) {
    if (
      r.scenario === 'BU' &&
      r.view === control.view &&
      r.inPeriodFlag === 1 &&
      matchesDimensionFilters(r, control)
    ) {
      buPoints.push({
        project: r.project,
        resourceType: r.resourceType,
        country: r.country,
        profile: r.profile,
        dimKey: r.dimKey,
        pd: r.pdDays,
        cost: r.computedCost,
        capex: r.capexCost,
      });
    }
  }

  // Extract filtered Comparison points: AC for MTD/YTD, FC27 (AC + Forecast) for Full Year
  const compPoints: SimplePoint[] = [];
  if (isFullYear) {
    for (const pt of fc27KeyPoints) {
      if (pt.view === control.view && matchesDimensionFilters(pt, control)) {
        compPoints.push({
          project: pt.project,
          resourceType: pt.resourceType,
          country: pt.country,
          profile: pt.profile,
          dimKey: pt.dimKey,
          pd: pt.pdDays,
          cost: pt.cost,
          capex: pt.capexCost,
        });
      }
    }
  } else {
    for (const r of costRows) {
      if (
        r.scenario === 'AC' &&
        r.view === control.view &&
        r.inPeriodFlag === 1 &&
        matchesDimensionFilters(r, control)
      ) {
        compPoints.push({
          project: r.project,
          resourceType: r.resourceType,
          country: r.country,
          profile: r.profile,
          dimKey: r.dimKey,
          pd: r.pdDays,
          cost: r.computedCost,
          capex: r.capexCost,
        });
      }
    }
  }

  const core = runChainSubstitution(buPoints, compPoints, dimMasterMap, control.view);

  // Build Waterfall Steps (Base + Height for Stacked Column rendering)
  const buildDeltaStep = (
    id: string,
    label: string,
    prevCum: number,
    delta: number,
  ): WaterfallStep => {
    const nextCum = prevCum + delta;
    return {
      id,
      label,
      kind: 'delta',
      value: delta,
      base: Math.min(prevCum, nextCum),
      height: Math.abs(delta),
      cumulative: nextCum,
    };
  };

  const waterfall: WaterfallStep[] = [
    {
      id: 'bu27',
      label: 'BU27',
      kind: 'total',
      value: core.s0,
      base: 0,
      height: core.s0,
      cumulative: core.s0,
    },
    buildDeltaStep('vol', 'PD Volume', core.s0, core.deltaVolume),
    buildDeltaStep('ie', 'Int/Ext Mix', core.s1, core.deltaIE),
    buildDeltaStep('cty', 'Country Mix', core.s2, core.deltaCountry),
    buildDeltaStep('prof', 'Profile Mix', core.s3, core.deltaProfile),
    buildDeltaStep('rate', 'Unit Rate', core.s4, core.deltaRate),
    {
      id: 'comp',
      label: comparisonLabel,
      kind: 'total',
      value: core.s5,
      base: 0,
      height: core.s5,
      cumulative: core.s5,
    },
  ];

  // Drilldown by Project & by Country
  const buildDrilldown = (
    selector: (p: SimplePoint) => string,
  ): VarianceDrilldownItem[] => {
    const keys = new Set<string>();
    for (const p of buPoints) keys.add(selector(p));
    for (const p of compPoints) keys.add(selector(p));

    const results: VarianceDrilldownItem[] = [];
    for (const key of Array.from(keys).sort()) {
      const subBu = buPoints.filter((p) => selector(p) === key);
      const subComp = compPoints.filter((p) => selector(p) === key);
      const subCore = runChainSubstitution(subBu, subComp, dimMasterMap, control.view);
      results.push({
        key,
        buPd: subCore.totalBuPd,
        compPd: subCore.totalCompPd,
        buCost: subCore.s0,
        compCost: subCore.s5,
        totalVariance: subCore.totalVariance,
        variancePct: subCore.totalVariancePct,
        deltaVolume: subCore.deltaVolume,
        deltaIE: subCore.deltaIE,
        deltaCountry: subCore.deltaCountry,
        deltaProfile: subCore.deltaProfile,
        deltaRate: subCore.deltaRate,
        residual: subCore.residual,
      });
    }
    return results;
  };

  return {
    comparisonLabel,
    ...core,
    waterfall,
    byProject: buildDrilldown((p) => p.project),
    byCountry: buildDrilldown((p) => p.country),
  };
}
