import {formatCHF, formatPct, formatSignedCHF, formatSignedPct, makeDimKey} from './formatters';
import {
  AuditCheckItem,
  AuditReport,
  AuditStatus,
  CostEngineSummary,
  ForecastEngineResult,
  VarianceEngineResult,
  WorkbookState,
} from './types';

export function computeAuditReport(
  state: WorkbookState,
  costSummary: CostEngineSummary,
  forecastResult: ForecastEngineResult,
  varianceResult: VarianceEngineResult,
): AuditReport {
  const checks: AuditCheckItem[] = [];

  // CHK-01: Source Cost vs Cost Engine Total Cost (|delta| < 0.01)
  const chk01Delta = Math.abs(costSummary.sourceReconciliationDelta);
  const chk01Details: string[] = [];
  if (chk01Delta >= 0.01) {
    const mismatched = costSummary.rows
      .filter((r) => Math.abs(r.sourceDelta) >= 0.01)
      .slice(0, 5);
    for (const m of mismatched) {
      chk01Details.push(
        `${m.monthName} ${m.scenario} (${m.view}) ${m.project} [${m.dimKey}]: Source ${formatCHF(m.pdCost, 2)} vs Engine ${formatCHF(m.computedCost, 2)} (Delta ${formatSignedCHF(m.sourceDelta, 2)})`,
      );
    }
  }
  checks.push({
    code: 'CHK-01',
    title: 'Source vs. Cost Engine Reconciliation',
    ruleDescription:
      'Total source PD_Cost in 05_Input_Data must equal computed PD_Days × Unit_Rate in 07_Cost_Engine.',
    toleranceLabel: '|Δ| < CHF 0.01',
    measuredValue: formatSignedCHF(costSummary.sourceReconciliationDelta, 2),
    severity: 'Blocking',
    status: chk01Delta < 0.01 ? 'PASS' : 'FAIL',
    details: chk01Details,
    fixSheet: '05_Input_Data',
  });

  // CHK-02: 5-Factor Variance Bridge Closure (|residual| < 0.01)
  const chk02Delta = Math.abs(varianceResult.residual);
  checks.push({
    code: 'CHK-02',
    title: 'Five-Factor Variance Bridge Closure',
    ruleDescription:
      'Sum of Volume + Int/Ext + Country + Profile + Rate impacts must equal exact total variance (S5 - S0).',
    toleranceLabel: '|Residual| < CHF 0.01',
    measuredValue: formatCHF(varianceResult.residual, 2),
    severity: 'Blocking',
    status: chk02Delta < 0.01 ? 'PASS' : 'FAIL',
    details:
      chk02Delta >= 0.01
        ? [
            `Bridge residual of ${formatCHF(varianceResult.residual, 2)} detected in 09_Variance_Engine.`,
          ]
        : [],
    fixSheet: '09_Variance_Engine',
  });

  // CHK-03: Unmapped Dimensions & Unbudgeted Actuals Check
  const validDimKeys = new Set(
    state.dimMaster.map((dm) =>
      makeDimKey(dm.resourceType, dm.country, dm.profile),
    ),
  );
  const validProjects = new Set(state.validProjects);
  const unmappedIssues = new Set<string>();

  for (const row of costSummary.rows) {
    if (!validDimKeys.has(row.dimKey)) {
      unmappedIssues.add(`Unmapped Dimension Key in tbl_Dim_Master: ${row.dimKey}`);
    }
    if (!validProjects.has(row.project)) {
      unmappedIssues.add(`Unregistered Project in Master Data: ${row.project}`);
    }
  }
  for (const dk of varianceResult.unbudgetedDimKeys) {
    unmappedIssues.add(
      `Unbudgeted Actual/Forecast Dimension (fallback rate applied): ${dk}`,
    );
  }
  const chk03List = Array.from(unmappedIssues);
  checks.push({
    code: 'CHK-03',
    title: 'Dimension Mapping & Unbudgeted Coverage',
    ruleDescription:
      'All Projects, Countries, Profiles, and Resource Types in tbl_Fact_Data must exist in 06_Parameters Master Data and Budget.',
    toleranceLabel: 'Count = 0',
    measuredValue: `${chk03List.length} ${chk03List.length === 1 ? 'item' : 'items'}`,
    severity: 'Warning',
    status: chk03List.length === 0 ? 'PASS' : 'WARN',
    details: chk03List.slice(0, 8),
    fixSheet: '06_Parameters',
  });

  // CHK-04: 2028-2029 Mix Normalization Check (|sum - 1| < 0.0001)
  const dev28 = Math.abs(forecastResult.alloc2028.effectiveMixSum - 1);
  const dev29 = Math.abs(forecastResult.alloc2029.effectiveMixSum - 1);
  const chk04Pass = dev28 < 0.0001 && dev29 < 0.0001;
  const chk04Details: string[] = [];
  if (dev28 >= 0.0001) {
    chk04Details.push(
      `2028 Effective Mix sums to ${formatPct(forecastResult.alloc2028.effectiveMixSum, 2)} (must equal 100.00%).`,
    );
  }
  if (dev29 >= 0.0001) {
    chk04Details.push(
      `2029 Effective Mix sums to ${formatPct(forecastResult.alloc2029.effectiveMixSum, 2)} (must equal 100.00%).`,
    );
  }
  checks.push({
    code: 'CHK-04',
    title: '2028–2029 Mix Normalization',
    ruleDescription:
      'Effective resource allocation mix percentages for both 2028 and 2029 must sum to exactly 100.00%.',
    toleranceLabel: '|ΣMix - 100%| < 0.01%',
    measuredValue: `2028: ${formatPct(forecastResult.alloc2028.effectiveMixSum, 2)} · 2029: ${formatPct(forecastResult.alloc2029.effectiveMixSum, 2)}`,
    severity: 'Blocking',
    status: chk04Pass ? 'PASS' : 'FAIL',
    details: chk04Details,
    fixSheet: '06_Parameters',
  });

  // CHK-05: Year Calibration, Negative PD, Empty Rate, Out-of-Range CAPEX%
  const chk05Issues: string[] = [];
  for (const row of costSummary.rows) {
    if (row.effectiveFiscalYear !== 2027) {
      chk05Issues.push(
        `Row ${row.id} (${row.project}): Invalid fiscal year ${row.effectiveFiscalYear} (expected 2027; enable 2026->2027 mapping if needed).`,
      );
    }
    if (row.pdDays < 0) {
      chk05Issues.push(
        `Row ${row.id} (${row.project} ${row.monthName}): Negative PD_Days (${row.pdDays}).`,
      );
    }
    if (!Number.isFinite(row.unitRate) || row.unitRate <= 0) {
      chk05Issues.push(
        `Row ${row.id} (${row.project} ${row.monthName}): Missing or non-positive Unit_Rate (${row.unitRate}).`,
      );
    }
    if (row.capexPct < 0 || row.capexPct > 1) {
      chk05Issues.push(
        `Row ${row.id} (${row.project} ${row.monthName}): CAPEX% out of range (${formatPct(row.capexPct, 1)}).`,
      );
    }
  }
  checks.push({
    code: 'CHK-05',
    title: 'Fiscal Year, Rate & Boundary Integrity',
    ruleDescription:
      'No unmapped 2026 rows, negative PD days, zero/empty rates, or CAPEX% outside 0%–100%.',
    toleranceLabel: 'Violations = 0',
    measuredValue: `${chk05Issues.length} ${chk05Issues.length === 1 ? 'violation' : 'violations'}`,
    severity: 'Blocking',
    status: chk05Issues.length === 0 ? 'PASS' : 'FAIL',
    details: chk05Issues.slice(0, 8),
    fixSheet: '05_Input_Data',
  });

  // CHK-06: FC27 Full-Year Continuity Check
  const chk06Delta = Math.abs(forecastResult.fc27Totals.continuityDelta);
  checks.push({
    code: 'CHK-06',
    title: 'FC27 Full-Year Continuity',
    ruleDescription:
      'Full-year FC27 total must equal YTD Actuals (months 1..Cutoff) plus Remaining L3M Forecast.',
    toleranceLabel: '|Δ| < CHF 0.01',
    measuredValue: formatSignedCHF(forecastResult.fc27Totals.continuityDelta, 2),
    severity: 'Blocking',
    status: chk06Delta < 0.01 ? 'PASS' : 'FAIL',
    details:
      chk06Delta >= 0.01
        ? [
            `Continuity delta of ${formatSignedCHF(forecastResult.fc27Totals.continuityDelta, 2)} in 08_Forecast_Engine.`,
          ]
        : [],
    fixSheet: '08_Forecast_Engine',
  });

  const passCount = checks.filter((c) => c.status === 'PASS').length;
  const warnCount = checks.filter((c) => c.status === 'WARN').length;
  const failCount = checks.filter((c) => c.status === 'FAIL').length;

  let overallStatus: AuditStatus = 'PASS';
  let bannerText = `All audit checks passed (${passCount}/6) — Model reconciled`;

  if (failCount > 0) {
    overallStatus = 'FAIL';
    bannerText = `Data audit alert (${failCount} blocking ${failCount === 1 ? 'check' : 'checks'} failed) — Review 10_Data_Check`;
  } else if (warnCount > 0) {
    overallStatus = 'WARN';
    bannerText = `Audit passed with warnings (${warnCount} ${warnCount === 1 ? 'notice' : 'notices'}) — Review 10_Data_Check`;
  }

  return {
    checks,
    passCount,
    warnCount,
    failCount,
    overallStatus,
    bannerText,
  };
}

export function buildExecutiveInsight(
  variance: VarianceEngineResult,
  horizonLabel: string,
  viewLabel: string,
): {headline: string; detail: string; action: string} {
  const drivers = [
    {name: 'PD Volume', val: variance.deltaVolume},
    {name: 'Internal/External Mix', val: variance.deltaIE},
    {name: 'Country Mix', val: variance.deltaCountry},
    {name: 'Resource Profile Mix', val: variance.deltaProfile},
    {name: 'Unit Rate', val: variance.deltaRate},
  ].sort((a, b) => Math.abs(b.val) - Math.abs(a.val));

  const topDriver = drivers[0];
  const secondDriver = drivers[1];
  const direction = variance.totalVariance >= 0 ? 'above' : 'below';

  const topProject = [...variance.byProject].sort(
    (a, b) => Math.abs(b.totalVariance) - Math.abs(a.totalVariance),
  )[0];

  const headline = `${horizonLabel} ${viewLabel} ${variance.comparisonLabel} is ${formatSignedCHF(variance.totalVariance)} (${formatSignedPct(variance.totalVariancePct)}) ${direction} BU27, primarily driven by ${topDriver.name} (${formatSignedCHF(topDriver.val)}).`;

  const detail = topProject
    ? `Secondary driver is ${secondDriver.name} (${formatSignedCHF(secondDriver.val)}). At the portfolio level, ${topProject.key} accounts for the largest swing at ${formatSignedCHF(topProject.totalVariance)} (${formatSignedPct(topProject.variancePct)}).`
    : `Secondary driver is ${secondDriver.name} (${formatSignedCHF(secondDriver.val)}). Five-factor bridge closes with ${formatCHF(variance.residual, 2)} residual.`;

  let action =
    'Maintain current delivery governance and monitor L3M run-rate trajectory ahead of next month close.';
  if (topDriver.name === 'PD Volume' && topDriver.val > 0) {
    action =
      'Review project demand gates and external contractor burn-rate in the highest-variance workstreams before locking Q4 commitments.';
  } else if (topDriver.name === 'Internal/External Mix' && topDriver.val > 0) {
    action =
      'Accelerate internal hiring conversions or re-balance external vendor staffing mix in 06_Parameters to protect 2028–2029 P&L targets.';
  } else if (topDriver.name === 'Unit Rate' && topDriver.val > 0) {
    action =
      'Audit supplier rate cards and senior-level billing exceptions against Governance Standard Rates in 06_Parameters.';
  } else if (topDriver.name === 'Country Mix' && topDriver.val > 0) {
    action =
      'Assess nearshore (PL) and offshore (IN) staffing ratios to offset onshore (CH/DE) delivery concentration.';
  }

  return {headline, detail, action};
}
