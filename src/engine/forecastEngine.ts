import {matchesDimensionFilters} from './costEngine';
import {getMonthName, makeDimKey} from './formatters';
import {
  Allocation2829Row,
  ControlParams,
  CostEngineRow,
  DimMasterRow,
  Fc27KeyMonthlyPoint,
  Fc27MonthlyRow,
  ForecastEngineResult,
  L3mKeyDiagnostic,
  MixOverrideRow,
  Plan2829Input,
  ResourceType,
  ViewMode,
  YearAllocationSummary,
} from './types';

export function computeForecastEngine(
  costRows: CostEngineRow[],
  control: ControlParams,
  dimMaster: DimMasterRow[],
  plan2829: Plan2829Input,
  mixOverrides: MixOverrideRow[],
): ForecastEngineResult {
  // 1. Auto-detect latest AC month with positive PD
  let autoLastAcMonth = 0;
  for (const row of costRows) {
    if (row.scenario === 'AC' && row.pdDays > 0 && row.monthNum > autoLastAcMonth) {
      autoLastAcMonth = row.monthNum;
    }
  }
  if (autoLastAcMonth === 0) {
    autoLastAcMonth = 1;
  }

  const effectiveCutoffMonth = Math.max(
    1,
    Math.min(12, control.manualCutoffMonth ?? autoLastAcMonth),
  );
  const l3mStartMonth = Math.max(1, effectiveCutoffMonth - 2);
  const l3mSpanMonths = effectiveCutoffMonth - l3mStartMonth + 1;

  // 2. Index rows by (view|fullKey)
  interface KeyMeta {
    view: ViewMode;
    project: string;
    resourceType: ResourceType;
    country: string;
    profile: string;
    dimKey: string;
    fullKey: string;
  }

  const keyMetaMap = new Map<string, KeyMeta>();
  const acByKeyMonth = new Map<string, {pd: number; cost: number; capex: number}>();
  const buByKeyMonth = new Map<string, {pd: number; cost: number; capex: number}>();
  const buByKeyYear = new Map<string, {pd: number; cost: number; capex: number}>();

  for (const row of costRows) {
    const compositeKey = `${row.view}||${row.fullKey}`;
    if (!keyMetaMap.has(compositeKey)) {
      keyMetaMap.set(compositeKey, {
        view: row.view,
        project: row.project,
        resourceType: row.resourceType,
        country: row.country,
        profile: row.profile,
        dimKey: row.dimKey,
        fullKey: row.fullKey,
      });
    }

    const monthKey = `${compositeKey}||${row.monthNum}`;
    if (row.scenario === 'AC') {
      const prev = acByKeyMonth.get(monthKey) ?? {pd: 0, cost: 0, capex: 0};
      prev.pd += row.pdDays;
      prev.cost += row.computedCost;
      prev.capex += row.capexCost;
      acByKeyMonth.set(monthKey, prev);
    } else if (row.scenario === 'BU') {
      const prev = buByKeyMonth.get(monthKey) ?? {pd: 0, cost: 0, capex: 0};
      prev.pd += row.pdDays;
      prev.cost += row.computedCost;
      prev.capex += row.capexCost;
      buByKeyMonth.set(monthKey, prev);

      const prevYr = buByKeyYear.get(compositeKey) ?? {pd: 0, cost: 0, capex: 0};
      prevYr.pd += row.pdDays;
      prevYr.cost += row.computedCost;
      prevYr.capex += row.capexCost;
      buByKeyYear.set(compositeKey, prevYr);
    }
  }

  const dimMasterMap = new Map<string, DimMasterRow>();
  for (const dm of dimMaster) {
    dimMasterMap.set(makeDimKey(dm.resourceType, dm.country, dm.profile), dm);
  }

  // 3. Build L3M diagnostics and full 12-month FC27 key points
  const l3mDiagnostics: L3mKeyDiagnostic[] = [];
  const fc27KeyPoints: Fc27KeyMonthlyPoint[] = [];

  // Track L3M P&L weighted rates by dimKey for 2028-2029 FC27_L3M_Rate basis
  const l3mPnlByDimKey = new Map<string, {pd: number; cost: number; capex: number}>();

  for (const [compositeKey, meta] of keyMetaMap.entries()) {
    let l3mTotalPd = 0;
    let l3mTotalCost = 0;
    let l3mTotalCapex = 0;
    const nonZeroMonthlyRates: number[] = [];

    for (let m = l3mStartMonth; m <= effectiveCutoffMonth; m++) {
      const ac = acByKeyMonth.get(`${compositeKey}||${m}`);
      if (ac && ac.pd > 0) {
        l3mTotalPd += ac.pd;
        l3mTotalCost += ac.cost;
        l3mTotalCapex += ac.capex;
        nonZeroMonthlyRates.push(ac.cost / ac.pd);
      }
    }

    const buYear = buByKeyYear.get(compositeKey) ?? {pd: 0, cost: 0, capex: 0};
    const dm = dimMasterMap.get(meta.dimKey);
    const dmFallbackRate = dm
      ? meta.view === 'Governance'
        ? dm.govStdRate
        : dm.pnlEffRate
      : 0;
    const bu27FallbackRate = buYear.pd > 0 ? buYear.cost / buYear.pd : dmFallbackRate;
    const bu27FallbackCapexPct =
      meta.view === 'P&L'
        ? buYear.cost > 0
          ? buYear.capex / buYear.cost
          : dm?.defaultCapexPct ?? 0
        : 0;

    const usedBuFallback = l3mTotalPd <= 0;
    const l3mAvgPd = l3mTotalPd / l3mSpanMonths;
    const l3mWeightedRate =
      l3mTotalPd > 0 ? l3mTotalCost / l3mTotalPd : bu27FallbackRate;
    const l3mSimpleRate =
      nonZeroMonthlyRates.length > 0
        ? nonZeroMonthlyRates.reduce((a, b) => a + b, 0) /
          nonZeroMonthlyRates.length
        : bu27FallbackRate;
    const selectedFcRate =
      control.fcRateMethod === 'Weighted_Avg' ? l3mWeightedRate : l3mSimpleRate;
    const l3mWeightedCapexPct =
      meta.view === 'P&L'
        ? l3mTotalCost > 0
          ? l3mTotalCapex / l3mTotalCost
          : bu27FallbackCapexPct
        : 0;

    if (meta.view === 'P&L' && l3mTotalPd > 0) {
      const dPrev = l3mPnlByDimKey.get(meta.dimKey) ?? {pd: 0, cost: 0, capex: 0};
      dPrev.pd += l3mTotalPd;
      dPrev.cost += l3mTotalCost;
      dPrev.capex += l3mTotalCapex;
      l3mPnlByDimKey.set(meta.dimKey, dPrev);
    }

    l3mDiagnostics.push({
      view: meta.view,
      project: meta.project,
      resourceType: meta.resourceType,
      country: meta.country,
      profile: meta.profile,
      dimKey: meta.dimKey,
      fullKey: meta.fullKey,
      l3mStartMonth,
      l3mEndMonth: effectiveCutoffMonth,
      spanMonths: l3mSpanMonths,
      l3mTotalPd,
      l3mTotalCost,
      l3mAvgPd,
      l3mWeightedRate,
      l3mSimpleRate,
      selectedFcRate,
      bu27FallbackRate,
      l3mWeightedCapexPct,
      usedBuFallback,
    });

    for (let m = 1; m <= 12; m++) {
      if (m <= effectiveCutoffMonth) {
        const ac = acByKeyMonth.get(`${compositeKey}||${m}`) ?? {
          pd: 0,
          cost: 0,
          capex: 0,
        };
        const unitRate = ac.pd > 0 ? ac.cost / ac.pd : 0;
        const capexCost = meta.view === 'P&L' ? ac.capex : 0;
        fc27KeyPoints.push({
          ...meta,
          monthNum: m,
          status: 'Actual',
          pdDays: ac.pd,
          unitRate,
          cost: ac.cost,
          capexCost,
          expensedCost: meta.view === 'P&L' ? ac.cost - capexCost : ac.cost,
        });
      } else {
        const fcPd = l3mAvgPd;
        const fcCost = fcPd * selectedFcRate;
        const capexCost =
          meta.view === 'P&L' ? fcCost * l3mWeightedCapexPct : 0;
        fc27KeyPoints.push({
          ...meta,
          monthNum: m,
          status: 'Forecast',
          pdDays: fcPd,
          unitRate: selectedFcRate,
          cost: fcCost,
          capexCost,
          expensedCost: meta.view === 'P&L' ? fcCost - capexCost : fcCost,
        });
      }
    }
  }

  // 4. Aggregate monthly FC27 vs BU27 for current view & filters
  const fc27Monthly: Fc27MonthlyRow[] = Array.from({length: 12}, (_, i) => {
    const m = i + 1;
    return {
      monthNum: m,
      monthName: getMonthName(m),
      status: m <= effectiveCutoffMonth ? 'Actual' : 'Forecast',
      buPd: 0,
      buCost: 0,
      buCapex: 0,
      buExpensed: 0,
      fcPd: 0,
      fcCost: 0,
      fcCapex: 0,
      fcExpensed: 0,
      varianceCost: 0,
    };
  });

  for (const row of costRows) {
    if (
      row.scenario === 'BU' &&
      row.view === control.view &&
      matchesDimensionFilters(row, control)
    ) {
      const bucket = fc27Monthly[row.monthNum - 1];
      if (bucket) {
        bucket.buPd += row.pdDays;
        bucket.buCost += row.computedCost;
        bucket.buCapex += row.capexCost;
        bucket.buExpensed += row.expensedCost;
      }
    }
  }

  for (const pt of fc27KeyPoints) {
    if (pt.view === control.view && matchesDimensionFilters(pt, control)) {
      const bucket = fc27Monthly[pt.monthNum - 1];
      if (bucket) {
        bucket.fcPd += pt.pdDays;
        bucket.fcCost += pt.cost;
        bucket.fcCapex += pt.capexCost;
        bucket.fcExpensed += pt.expensedCost;
      }
    }
  }

  let ytdActualCost = 0;
  let remainingForecastCost = 0;
  let fyForecastCost = 0;
  let fyBudgetCost = 0;
  let fyForecastPd = 0;
  let fyBudgetPd = 0;
  let fyForecastCapex = 0;
  let fyForecastExpensed = 0;
  let fyBudgetCapex = 0;

  for (const row of fc27Monthly) {
    row.varianceCost = row.fcCost - row.buCost;
    fyForecastCost += row.fcCost;
    fyBudgetCost += row.buCost;
    fyForecastPd += row.fcPd;
    fyBudgetPd += row.buPd;
    fyForecastCapex += row.fcCapex;
    fyForecastExpensed += row.fcExpensed;
    fyBudgetCapex += row.buCapex;

    if (row.status === 'Actual') {
      ytdActualCost += row.fcCost;
    } else {
      remainingForecastCost += row.fcCost;
    }
  }

  const continuityDelta = fyForecastCost - (ytdActualCost + remainingForecastCost);

  // 5. Part B: 2028-2029 Five-Step Governance-to-P&L Allocation Engine
  const buGovByDim = new Map<string, {pd: number; cost: number; resourceType: ResourceType; country: string; profile: string}>();
  const buPnlByDim = new Map<string, {pd: number; cost: number; capex: number}>();
  let totalBuGovCost = 0;

  for (const row of costRows) {
    if (row.scenario !== 'BU') continue;
    if (row.view === 'Governance') {
      totalBuGovCost += row.computedCost;
      const prev = buGovByDim.get(row.dimKey) ?? {
        pd: 0,
        cost: 0,
        resourceType: row.resourceType,
        country: row.country,
        profile: row.profile,
      };
      prev.pd += row.pdDays;
      prev.cost += row.computedCost;
      buGovByDim.set(row.dimKey, prev);
    } else {
      const prev = buPnlByDim.get(row.dimKey) ?? {pd: 0, cost: 0, capex: 0};
      prev.pd += row.pdDays;
      prev.cost += row.computedCost;
      prev.capex += row.capexCost;
      buPnlByDim.set(row.dimKey, prev);
    }
  }

  const allDimKeys = new Map<
    string,
    {resourceType: ResourceType; country: string; profile: string}
  >();
  for (const dm of dimMaster) {
    const dk = makeDimKey(dm.resourceType, dm.country, dm.profile);
    allDimKeys.set(dk, {
      resourceType: dm.resourceType,
      country: dm.country,
      profile: dm.profile,
    });
  }
  for (const [dk, val] of buGovByDim.entries()) {
    if (!allDimKeys.has(dk)) {
      allDimKeys.set(dk, {
        resourceType: val.resourceType,
        country: val.country,
        profile: val.profile,
      });
    }
  }
  for (const ov of mixOverrides) {
    if (!allDimKeys.has(ov.dimKey)) {
      allDimKeys.set(ov.dimKey, {
        resourceType: ov.resourceType,
        country: ov.country,
        profile: ov.profile,
      });
    }
  }

  const overrideMap = new Map<string, MixOverrideRow>();
  for (const ov of mixOverrides) {
    overrideMap.set(ov.dimKey, ov);
  }

  const bu27MixByDimKey: Record<string, number> = {};
  for (const dk of allDimKeys.keys()) {
    const gov = buGovByDim.get(dk);
    bu27MixByDimKey[dk] =
      totalBuGovCost > 0 && gov ? gov.cost / totalBuGovCost : 0;
  }

  const buildYearAllocation = (year: 2028 | 2029): YearAllocationSummary => {
    const stepExponent = year === 2028 ? 1 : 2;
    const totalGovInput =
      year === 2028 ? plan2829.govTotalCost2028 : plan2829.govTotalCost2029;
    const capexOverride =
      year === 2028
        ? plan2829.capexPct2028Override
        : plan2829.capexPct2029Override;

    const allocRows: Allocation2829Row[] = [];
    let effectiveMixSum = 0;
    let totalGovCost = 0;
    let totalImpliedPd = 0;
    let totalPnlCost = 0;
    let totalCapex = 0;
    let totalExpensed = 0;

    for (const [dimKey, meta] of allDimKeys.entries()) {
      const bu27MixPct = bu27MixByDimKey[dimKey] ?? 0;
      const ov = overrideMap.get(dimKey);
      const manualOverridePct =
        year === 2028
          ? ov?.override2028Pct ?? null
          : ov?.override2029Pct ?? null;
      const effectiveMixPct =
        manualOverridePct !== null ? manualOverridePct : bu27MixPct;

      const dm = dimMasterMap.get(dimKey);
      const govStats = buGovByDim.get(dimKey);
      const pnlStats = buPnlByDim.get(dimKey);
      const l3mPnlStats = l3mPnlByDimKey.get(dimKey);

      const govRateBase =
        govStats && govStats.pd > 0
          ? govStats.cost / govStats.pd
          : dm?.govStdRate ?? 1000;
      const govRateInflated =
        govRateBase * Math.pow(1 + plan2829.govRateInflationPct, stepExponent);

      const govCost = totalGovInput * effectiveMixPct;
      const impliedPd = govRateInflated > 0 ? govCost / govRateInflated : 0;

      const buPnlRate =
        pnlStats && pnlStats.pd > 0
          ? pnlStats.cost / pnlStats.pd
          : dm?.pnlEffRate ?? govRateBase;
      const fcL3mPnlRate =
        l3mPnlStats && l3mPnlStats.pd > 0
          ? l3mPnlStats.cost / l3mPnlStats.pd
          : buPnlRate;
      const customPnlRate = dm?.custom2829PnlRate ?? buPnlRate;

      let pnlRateBase = buPnlRate;
      if (control.rateBasis2829 === 'FC27_L3M_Rate') {
        pnlRateBase = fcL3mPnlRate;
      } else if (control.rateBasis2829 === 'Custom_Param') {
        pnlRateBase = customPnlRate;
      }

      const pnlRateInflated =
        pnlRateBase * Math.pow(1 + plan2829.pnlRateInflationPct, stepExponent);
      const pnlCost = impliedPd * pnlRateInflated;

      const buDimCapexPct =
        pnlStats && pnlStats.cost > 0
          ? pnlStats.capex / pnlStats.cost
          : dm?.defaultCapexPct ?? 0.55;
      const capexPct = capexOverride !== null ? capexOverride : buDimCapexPct;
      const capexCost = pnlCost * capexPct;
      const expensedCost = pnlCost - capexCost;

      effectiveMixSum += effectiveMixPct;
      totalGovCost += govCost;
      totalImpliedPd += impliedPd;
      totalPnlCost += pnlCost;
      totalCapex += capexCost;
      totalExpensed += expensedCost;

      allocRows.push({
        year,
        dimKey,
        resourceType: meta.resourceType,
        country: meta.country,
        profile: meta.profile,
        bu27MixPct,
        manualOverridePct,
        effectiveMixPct,
        govRateBase,
        govRateInflated,
        govCost,
        impliedPd,
        pnlRateBase,
        pnlRateInflated,
        pnlCost,
        capexPct,
        capexCost,
        expensedCost,
      });
    }

    return {
      year,
      rows: allocRows,
      effectiveMixSum,
      totalGovCost,
      totalImpliedPd,
      totalPnlCost,
      totalCapex,
      totalExpensed,
      weightedCapexPct: totalPnlCost > 0 ? totalCapex / totalPnlCost : 0,
    };
  };

  return {
    autoLastAcMonth,
    effectiveCutoffMonth,
    l3mStartMonth,
    l3mSpanMonths,
    l3mDiagnostics,
    fc27KeyPoints,
    fc27Monthly,
    fc27Totals: {
      ytdActualCost,
      remainingForecastCost,
      fyForecastCost,
      fyBudgetCost,
      fyForecastPd,
      fyBudgetPd,
      fyForecastCapex,
      fyForecastExpensed,
      fyBudgetCapex,
      continuityDelta,
    },
    alloc2028: buildYearAllocation(2028),
    alloc2029: buildYearAllocation(2029),
    bu27MixByDimKey,
  };
}
