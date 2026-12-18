import React, {useState} from 'react';
import {buildExecutiveInsight} from '../../engine/auditEngine';
import {
  formatCHF,
  formatCHFCompact,
  formatNumber,
  formatPct,
  formatSignedCHF,
  formatSignedPct,
  getMonthName,
} from '../../engine/formatters';
import {
  AuditReport,
  ControlParams,
  ForecastEngineResult,
  SheetId,
  VarianceEngineResult,
} from '../../engine/types';
import {
  MonthlyTrendChart,
  ThreeYearPlanChart,
  WaterfallChart,
} from '../shared/Charts';
import {FilterBar, InlineDataBar} from '../shared/FilterBar';

interface DashboardViewProps {
  control: ControlParams;
  projects: string[];
  countries: string[];
  onControlChange: (patch: Partial<ControlParams>) => void;
  variance: VarianceEngineResult;
  forecast: ForecastEngineResult;
  audit: AuditReport;
  fc27GovTotal: number;
  fc27PnlExpensed: number;
  fc27PnlCapex: number;
  onNavigate: (sheet: SheetId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  control,
  projects,
  countries,
  onControlChange,
  variance,
  forecast,
  audit,
  fc27GovTotal,
  fc27PnlExpensed,
  fc27PnlCapex,
  onNavigate,
}) => {
  const [breakdownDim, setBreakdownDim] = useState<'country' | 'profile' | 'resource'>('country');

  const insight = buildExecutiveInsight(variance, control.horizon, control.view);
  const periodDescriptor =
    control.horizon === 'MTD'
      ? `${getMonthName(control.reportMonth)} 2027 (MTD)`
      : control.horizon === 'YTD'
        ? `Jan–${getMonthName(control.reportMonth)} 2027 (YTD)`
        : 'FY 2027 (Full Year)';

  const capexShareBu = variance.s0 > 0 ? variance.totalBuCapex / variance.s0 : 0;
  const capexShareComp =
    variance.s5 > 0 ? variance.totalCompCapex / variance.s5 : 0;

  // Compute structural breakdown for Chart D
  const breakdownRows = React.useMemo(() => {
    const map = new Map<string, {label: string; bu: number; comp: number}>();
    for (const r of variance.rows) {
      const key =
        breakdownDim === 'country'
          ? r.country
          : breakdownDim === 'profile'
            ? r.profile
            : r.resourceType;
      const prev = map.get(key) ?? {label: key, bu: 0, comp: 0};
      prev.bu += r.buCost;
      prev.comp += r.compCost;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.comp - a.comp);
  }, [variance.rows, breakdownDim]);

  const maxBreakdown = Math.max(
    1,
    ...breakdownRows.map((r) => Math.max(r.bu, r.comp)),
  );

  // Severe budget overrun anomaly threshold (>15% variance requires immediate executive action)
  const isVarianceAnomaly = Math.abs(variance.totalVariancePct) > 0.15;

  return (
    <div className="view-animate">
      {/* Page Header & Audit Status Banner */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">IT Cost FP&amp;A Executive Dashboard</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            01_Dashboard · {periodDescriptor} · {control.view} View ·{' '}
            {variance.comparisonLabel} vs. BU27 Baseline
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('10_Data_Check')}
          className={`status-pill cursor-pointer border-none transition-transform hover:scale-[1.02] ${
            audit.overallStatus === 'FAIL'
              ? 'status-pill-danger'
              : audit.overallStatus === 'WARN'
                ? 'status-pill-accent'
                : 'status-pill-ok'
          }`}
          aria-label="Open 10_Data_Check audit verification sheet"
        >
          <span>{audit.bannerText}</span>
        </button>
      </div>

      {/* Global Interactive Filters */}
      <FilterBar
        control={control}
        projects={projects}
        countries={countries}
        onChange={onControlChange}
      />

      {/* 4 KPI Cards — directional trends stay muted; only anomaly thresholds use --danger */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            BU27 Budget ({control.horizon})
          </div>
          <div className="kpi-value mt-2">{formatCHFCompact(variance.s0)}</div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            {formatCHF(variance.s0)} · {formatNumber(variance.totalBuPd, 1)} PD
          </div>
        </div>

        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {variance.comparisonLabel} ({control.view})
          </div>
          <div className="kpi-value mt-2">{formatCHFCompact(variance.s5)}</div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            {formatCHF(variance.s5)} · {formatNumber(variance.totalCompPd, 1)} PD
          </div>
        </div>

        <div
          className="surface-card surface-card-hover p-5"
          style={
            isVarianceAnomaly
              ? {backgroundColor: 'var(--anomaly-bg)'}
              : undefined
          }
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Total Cost Variance
          </div>
          <div
            className="kpi-value mt-2"
            style={
              isVarianceAnomaly ? {color: 'var(--danger)'} : undefined
            }
          >
            {formatSignedCHF(variance.totalVariance)}
          </div>
          <div
            className="text-[12px] mt-2 tabular-nums"
            style={{
              color: isVarianceAnomaly ? 'var(--danger)' : 'var(--muted)',
              fontWeight: isVarianceAnomaly ? 600 : 400,
            }}
          >
            {formatSignedPct(variance.totalVariancePct)} vs. BU27 · Bridge
            residual {formatCHF(variance.residual, 2)}
          </div>
        </div>

        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {control.view === 'P&L' ? 'CAPEX Capitalization' : 'Blended Unit Rate'}
          </div>
          <div className="kpi-value mt-2">
            {control.view === 'P&L'
              ? formatPct(capexShareComp, 1)
              : formatCHF(
                  variance.totalCompPd > 0
                    ? variance.s5 / variance.totalCompPd
                    : 0,
                  0,
                )}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            {control.view === 'P&L'
              ? `${formatCHFCompact(variance.totalCompCapex)} CAPEX · BU27 ${formatPct(capexShareBu, 1)}`
              : `CHF / PD · BU27 avg ${formatCHF(
                  variance.totalBuPd > 0 ? variance.s0 / variance.totalBuPd : 0,
                  0,
                )}`}
          </div>
        </div>
      </div>

      {/* Insight Block */}
      <div className="insight-block mb-7">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
          Executive Variance Insight
        </div>
        <p className="text-[13px] font-semibold text-[var(--brand)]">
          {insight.headline}
        </p>
        <p className="text-[13px] text-[var(--body-text)] mt-1">
          {insight.detail}
        </p>
        <p className="text-[12px] text-[var(--muted)] mt-1.5">
          Recommended action: {insight.action}
        </p>
      </div>

      {/* Primary Charts Row: Waterfall + Monthly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-7">
        <WaterfallChart
          steps={variance.waterfall}
          title="Five-Factor Variance Bridge"
          subtitle={`Zero-residual chain substitution (${control.horizon} · ${control.view})`}
        />
        <MonthlyTrendChart
          monthly={forecast.fc27Monthly}
          title="2027 Monthly Cost Trend & L3M Forecast"
          subtitle={`Actuals Jan–${getMonthName(forecast.effectiveCutoffMonth)} · L3M Rolling Forecast ${
            forecast.effectiveCutoffMonth < 12
              ? `${getMonthName(forecast.effectiveCutoffMonth + 1)}–Dec`
              : 'Complete'
          }`}
        />
      </div>

      {/* Secondary Row: 3-Year Plan + Cost Structure Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ThreeYearPlanChart
          title="2027–2029 Three-Year Cost Outlook"
          subtitle="Governance Standard Cost vs. P&L Effective Cost (CAPEX + Expensed)"
          data={[
            {
              yearLabel: '2027 FC27',
              govCost: fc27GovTotal,
              pnlExpensed: fc27PnlExpensed,
              pnlCapex: fc27PnlCapex,
            },
            {
              yearLabel: '2028 Plan',
              govCost: forecast.alloc2028.totalGovCost,
              pnlExpensed: forecast.alloc2028.totalExpensed,
              pnlCapex: forecast.alloc2028.totalCapex,
            },
            {
              yearLabel: '2029 Plan',
              govCost: forecast.alloc2029.totalGovCost,
              pnlExpensed: forecast.alloc2029.totalExpensed,
              pnlCapex: forecast.alloc2029.totalCapex,
            },
          ]}
        />

        {/* Cost Structure Multi-Dimensional Breakdown */}
        <div className="surface-card surface-card-hover p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="section-title">Cost Structure Mix</h3>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                BU27 vs. {variance.comparisonLabel} share ({control.horizon})
              </p>
            </div>
            <div className="segmented-group" role="group" aria-label="Structure Dimension">
              <button
                type="button"
                className={`segmented-btn ${breakdownDim === 'country' ? 'segmented-btn-active' : ''}`}
                onClick={() => setBreakdownDim('country')}
              >
                Country
              </button>
              <button
                type="button"
                className={`segmented-btn ${breakdownDim === 'profile' ? 'segmented-btn-active' : ''}`}
                onClick={() => setBreakdownDim('profile')}
              >
                Profile
              </button>
              <button
                type="button"
                className={`segmented-btn ${breakdownDim === 'resource' ? 'segmented-btn-active' : ''}`}
                onClick={() => setBreakdownDim('resource')}
              >
                Int / Ext
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="text-left">Dimension</th>
                  <th className="text-right">BU27</th>
                  <th className="text-right">{variance.comparisonLabel}</th>
                  <th className="text-right">Share</th>
                  <th className="text-left w-28">Magnitude</th>
                </tr>
              </thead>
              <tbody>
                {breakdownRows.map((row) => {
                  const share = variance.s5 > 0 ? row.comp / variance.s5 : 0;
                  return (
                    <tr key={row.label}>
                      <td className="font-medium text-[var(--brand)]">
                        {row.label}
                      </td>
                      <td className="text-right tabular-nums text-[var(--muted)]">
                        {formatCHFCompact(row.bu)}
                      </td>
                      <td className="text-right tabular-nums font-medium text-[var(--brand)]">
                        {formatCHFCompact(row.comp)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatPct(share, 1)}
                      </td>
                      <td>
                        <InlineDataBar
                          value={row.comp}
                          max={maxBreakdown}
                          widthClass="w-24"
                        />
                      </td>
                    </tr>
                  );
                })}
                {breakdownRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center text-[var(--muted)] py-6"
                    >
                      No records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
