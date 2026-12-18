import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialWorkbookState} from './seedData';
import {computeCostEngine} from './costEngine';
import {computeForecastEngine} from './forecastEngine';
import {computeVarianceEngine} from './varianceEngine';
import {computeAuditReport} from './auditEngine';
import {
  generateCsvTemplate,
  parseFactCsv,
  validateBackupPayload,
} from './csvAndBackup';

test('07_Cost_Engine computes dual views and reconciles source cost to 0.00', () => {
  const state = createInitialWorkbookState();
  const cost = computeCostEngine(state.factData, state.control);

  assert.ok(cost.rows.length > 0);
  assert.ok(Math.abs(cost.sourceReconciliationDelta) < 0.01);
  assert.ok(cost.bu27FullYearGovCost > 0);
  assert.ok(cost.bu27FullYearPnlCost > 0);
  assert.ok(cost.bu27WeightedCapexPct > 0 && cost.bu27WeightedCapexPct < 1);

  // Verify MTD vs YTD vs Full Year period flags
  const mtdCost = computeCostEngine(state.factData, {
    ...state.control,
    horizon: 'MTD',
    reportMonth: 5,
  });
  const mtdInPeriod = mtdCost.rows.filter((r) => r.inPeriodFlag === 1);
  assert.ok(mtdInPeriod.every((r) => r.monthNum === 5));

  const ytdCost = computeCostEngine(state.factData, {
    ...state.control,
    horizon: 'YTD',
    reportMonth: 5,
  });
  const ytdInPeriod = ytdCost.rows.filter((r) => r.inPeriodFlag === 1);
  assert.ok(ytdInPeriod.every((r) => r.monthNum <= 5));
});

test('09_Variance_Engine 5-factor chain substitution closes with zero residual across all horizons and views', () => {
  const state = createInitialWorkbookState();
  const horizons: Array<'MTD' | 'YTD' | 'Full Year'> = ['MTD', 'YTD', 'Full Year'];
  const views: Array<'Governance' | 'P&L'> = ['Governance', 'P&L'];

  for (const view of views) {
    for (const horizon of horizons) {
      const control = {...state.control, view, horizon};
      const cost = computeCostEngine(state.factData, control);
      const fc = computeForecastEngine(
        cost.rows,
        control,
        state.dimMaster,
        state.plan2829,
        state.mixOverrides,
      );
      const variance = computeVarianceEngine(
        cost.rows,
        fc.fc27KeyPoints,
        control,
        state.dimMaster,
      );

      const sumFactors =
        variance.deltaVolume +
        variance.deltaIE +
        variance.deltaCountry +
        variance.deltaProfile +
        variance.deltaRate;

      assert.ok(
        Math.abs(sumFactors - variance.totalVariance) < 1e-4,
        `Bridge did not close for ${view}/${horizon}: residual=${variance.residual}`,
      );
      assert.ok(Math.abs(variance.residual) < 1e-4);

      for (const proj of variance.byProject) {
        assert.ok(
          Math.abs(proj.residual) < 1e-4,
          `Project ${proj.key} bridge did not close`,
        );
      }
      for (const cty of variance.byCountry) {
        assert.ok(
          Math.abs(cty.residual) < 1e-4,
          `Country ${cty.key} bridge did not close`,
        );
      }
    }
  }
});

test('09_Variance_Engine handles unbudgeted actual dimension without NaN or residual', () => {
  const state = createInitialWorkbookState();
  // Inject an AC row for a brand new unbudgeted country (SG / Senior)
  state.factData.push({
    id: 'unbudgeted-1',
    fiscalYear: 2027,
    monthNum: 9,
    monthName: 'Sep',
    scenario: 'AC',
    view: 'P&L',
    project: 'Core Banking Modernization',
    resourceType: 'External',
    country: 'SG',
    profile: 'Senior',
    pdDays: 15,
    unitRate: 1500,
    pdCost: 22500,
    capexPct: 0.6,
  });

  const cost = computeCostEngine(state.factData, state.control);
  const fc = computeForecastEngine(
    cost.rows,
    state.control,
    state.dimMaster,
    state.plan2829,
    state.mixOverrides,
  );
  const variance = computeVarianceEngine(
    cost.rows,
    fc.fc27KeyPoints,
    state.control,
    state.dimMaster,
  );

  assert.ok(Number.isFinite(variance.s4));
  assert.ok(Number.isFinite(variance.deltaRate));
  assert.ok(Math.abs(variance.residual) < 1e-4);
  assert.ok(variance.unbudgetedDimKeys.includes('External|SG|Senior'));

  // Audit CHK-03 should flag WARN
  const audit = computeAuditReport(state, cost, fc, variance);
  const chk03 = audit.checks.find((c) => c.code === 'CHK-03');
  assert.equal(chk03?.status, 'WARN');
});

test('08_Forecast_Engine L3M rolling window handles early-year cutoff (Jan/Feb) and 2028-2029 allocation', () => {
  const state = createInitialWorkbookState();

  // Test Jan cutoff (span = 1)
  const janControl = {...state.control, manualCutoffMonth: 1};
  const costJan = computeCostEngine(state.factData, janControl);
  const fcJan = computeForecastEngine(
    costJan.rows,
    janControl,
    state.dimMaster,
    state.plan2829,
    state.mixOverrides,
  );
  assert.equal(fcJan.l3mStartMonth, 1);
  assert.equal(fcJan.l3mSpanMonths, 1);
  assert.ok(Math.abs(fcJan.fc27Totals.continuityDelta) < 0.01);

  // Test Sep auto cutoff (span = 3: Jul-Sep)
  const costSep = computeCostEngine(state.factData, state.control);
  const fcSep = computeForecastEngine(
    costSep.rows,
    state.control,
    state.dimMaster,
    state.plan2829,
    state.mixOverrides,
  );
  assert.equal(fcSep.autoLastAcMonth, 9);
  assert.equal(fcSep.l3mStartMonth, 7);
  assert.equal(fcSep.l3mSpanMonths, 3);
  assert.ok(Math.abs(fcSep.alloc2028.effectiveMixSum - 1) < 1e-6);
  assert.ok(Math.abs(fcSep.alloc2029.effectiveMixSum - 1) < 1e-6);
  assert.ok(
    Math.abs(fcSep.alloc2028.totalGovCost - state.plan2829.govTotalCost2028) <
      0.01,
  );
  assert.ok(
    Math.abs(
      fcSep.alloc2028.totalCapex +
        fcSep.alloc2028.totalExpensed -
        fcSep.alloc2028.totalPnlCost,
    ) < 0.01,
  );
});

test('10_Data_Check passes 6/6 on clean seed data and flags injected anomalies accurately', () => {
  const cleanState = createInitialWorkbookState();
  const cleanCost = computeCostEngine(cleanState.factData, cleanState.control);
  const cleanFc = computeForecastEngine(
    cleanCost.rows,
    cleanState.control,
    cleanState.dimMaster,
    cleanState.plan2829,
    cleanState.mixOverrides,
  );
  const cleanVar = computeVarianceEngine(
    cleanCost.rows,
    cleanFc.fc27KeyPoints,
    cleanState.control,
    cleanState.dimMaster,
  );
  const cleanAudit = computeAuditReport(cleanState, cleanCost, cleanFc, cleanVar);
  assert.equal(cleanAudit.passCount, 6);
  assert.equal(cleanAudit.failCount, 0);
  assert.equal(cleanAudit.warnCount, 0);

  // Inject CHK-04 failure (Mix sum != 100%) and CHK-01 failure (source cost mismatch)
  const dirtyState = createInitialWorkbookState();
  dirtyState.mixOverrides[0].override2028Pct = 0.5;
  dirtyState.factData[0].pdCost += 500;

  const dirtyCost = computeCostEngine(dirtyState.factData, dirtyState.control);
  const dirtyFc = computeForecastEngine(
    dirtyCost.rows,
    dirtyState.control,
    dirtyState.dimMaster,
    dirtyState.plan2829,
    dirtyState.mixOverrides,
  );
  const dirtyVar = computeVarianceEngine(
    dirtyCost.rows,
    dirtyFc.fc27KeyPoints,
    dirtyState.control,
    dirtyState.dimMaster,
  );
  const dirtyAudit = computeAuditReport(dirtyState, dirtyCost, dirtyFc, dirtyVar);
  assert.equal(
    dirtyAudit.checks.find((c) => c.code === 'CHK-01')?.status,
    'FAIL',
  );
  assert.equal(
    dirtyAudit.checks.find((c) => c.code === 'CHK-04')?.status,
    'FAIL',
  );
});

test('CSV import parser and JSON backup validation work reliably', () => {
  const csv = generateCsvTemplate();
  const parsed = parseFactCsv(csv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].monthName, 'Oct');

  const badCsv = parseFactCsv('FiscalYear,MonthNum\n2027,13');
  assert.ok(badCsv.errors.length > 0);

  const state = createInitialWorkbookState();
  const validRes = validateBackupPayload(JSON.parse(JSON.stringify(state)));
  assert.equal(validRes.valid, true);

  const invalidRes = validateBackupPayload({foo: 'bar'});
  assert.equal(invalidRes.valid, false);
});
