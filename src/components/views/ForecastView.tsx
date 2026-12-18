import React, {useState} from 'react';
import {
  formatCHF,
  formatCHFCompact,
  formatNumber,
  formatPct,
  formatSignedCHF,
  getMonthName,
} from '../../engine/formatters';
import {
  ControlParams,
  FcRateMethod,
  ForecastEngineResult,
  MONTH_NAMES,
  RateBasis2829,
} from '../../engine/types';
import {MonthlyTrendChart} from '../shared/Charts';
import {FilterBar, InlineDataBar} from '../shared/FilterBar';

interface ForecastViewProps {
  control: ControlParams;
  projects: string[];
  countries: string[];
  onControlChange: (patch: Partial<ControlParams>) => void;
  forecast: ForecastEngineResult;
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  control,
  projects,
  countries,
  onControlChange,
  forecast,
}) => {
  const [allocYear, setAllocYear] = useState<2028 | 2029>(2028);
  const activeAlloc =
    allocYear === 2028 ? forecast.alloc2028 : forecast.alloc2029;
  const maxPnl = Math.max(1, ...activeAlloc.rows.map((r) => r.pnlCost));
  const mixMismatch = Math.abs(activeAlloc.effectiveMixSum - 1) >= 0.0001;

  return (
    <div className="view-animate">
      <div className="mb-6">
        <h1 className="page-title">FC27 Rolling Forecast &amp; 2028–2029 Allocation</h1>
        <p className="text-[13px] text-[var(--muted)] mt-1">
          04_Forecast · Combines YTD actuals (Jan–
          {getMonthName(forecast.effectiveCutoffMonth)}) with L3M run-rate
          forecast ({getMonthName(forecast.l3mStartMonth)}–
          {getMonthName(forecast.effectiveCutoffMonth)},{' '}
          {forecast.l3mSpanMonths}{' '}
          {forecast.l3mSpanMonths === 1 ? 'month' : 'months'}) plus 2028–2029
          P&amp;L and CAPEX projection.
        </p>
      </div>

      <FilterBar
        control={control}
        projects={projects}
        countries={countries}
        onChange={onControlChange}
        showHorizon={false}
        showMonth={false}
      />

      {/* Forecast Parameter Switch Bar */}
      <section className="surface-card px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              AC Cut-off Month
            </span>
            <select
              aria-label="Forecast Cut-off Month"
              className="filter-select"
              value={control.manualCutoffMonth ?? 'AUTO'}
              onChange={(e) =>
                onControlChange({
                  manualCutoffMonth:
                    e.target.value === 'AUTO' ? null : Number(e.target.value),
                })
              }
            >
              <option value="AUTO">
                Auto ({getMonthName(forecast.autoLastAcMonth)} 2027)
              </option>
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  Manual: {m} 2027
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              FC27 Rate Method
            </span>
            <div className="segmented-group" role="group" aria-label="FC27 Rate Method">
              {(
                [
                  {id: 'Weighted_Avg', label: 'Weighted Avg'},
                  {id: 'Simple_Avg', label: 'Simple Avg'},
                ] as Array<{id: FcRateMethod; label: string}>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`segmented-btn ${control.fcRateMethod === opt.id ? 'segmented-btn-active' : ''}`}
                  onClick={() => onControlChange({fcRateMethod: opt.id})}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            2028–2029 P&amp;L Rate Basis
          </span>
          <select
            aria-label="2028-2029 P&L Rate Basis"
            className="filter-select"
            value={control.rateBasis2829}
            onChange={(e) =>
              onControlChange({
                rateBasis2829: e.target.value as RateBasis2829,
              })
            }
          >
            <option value="BU27_Rate">BU27 Effective Rate</option>
            <option value="FC27_L3M_Rate">FC27 L3M Run-Rate</option>
            <option value="Custom_Param">Custom Parameter Rate</option>
          </select>
        </div>
      </section>

      {/* FC27 Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            YTD Actuals (Jan–{getMonthName(forecast.effectiveCutoffMonth)})
          </div>
          <div className="kpi-value mt-2">
            {formatCHFCompact(forecast.fc27Totals.ytdActualCost)}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            {formatCHF(forecast.fc27Totals.ytdActualCost)}
          </div>
        </div>

        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Remaining L3M Forecast
          </div>
          <div className="kpi-value mt-2">
            {formatCHFCompact(forecast.fc27Totals.remainingForecastCost)}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            {formatCHF(forecast.fc27Totals.remainingForecastCost)}
          </div>
        </div>

        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            FC27 Full Year ({control.view})
          </div>
          <div className="kpi-value mt-2">
            {formatCHFCompact(forecast.fc27Totals.fyForecastCost)}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            vs. BU27 {formatCHFCompact(forecast.fc27Totals.fyBudgetCost)} (
            {formatSignedCHF(
              forecast.fc27Totals.fyForecastCost -
                forecast.fc27Totals.fyBudgetCost,
            )}
            )
          </div>
        </div>

        <div className="surface-card surface-card-hover p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            2028 / 2029 P&amp;L Outlook
          </div>
          <div className="kpi-value mt-2">
            {formatCHFCompact(forecast.alloc2028.totalPnlCost)}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-2 tabular-nums">
            2029 P&amp;L: {formatCHFCompact(forecast.alloc2029.totalPnlCost)} ·
            CAPEX {formatPct(forecast.alloc2028.weightedCapexPct, 1)}
          </div>
        </div>
      </div>

      {/* Part A: FC27 Monthly Actual + Forecast Table & Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-8">
        <div className="xl:col-span-7 table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Month</th>
                <th className="text-left">Type</th>
                <th className="text-right">BU27 PD</th>
                <th className="text-right">FC27 PD</th>
                <th className="text-right">BU27 Cost</th>
                <th className="text-right">FC27 Cost</th>
                <th className="text-right">Variance</th>
              </tr>
            </thead>
            <tbody>
              {forecast.fc27Monthly.map((m) => (
                <tr key={m.monthNum}>
                  <td className="font-medium text-[var(--brand)]">
                    {m.monthName} 2027
                  </td>
                  <td>
                    <span
                      className={`status-pill ${
                        m.status === 'Forecast'
                          ? 'status-pill-accent'
                          : 'status-pill-neutral'
                      }`}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatNumber(m.buPd, 1)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatNumber(m.fcPd, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(m.buCost)}
                  </td>
                  <td className="text-right tabular-nums font-medium text-[var(--brand)]">
                    {formatCHF(m.fcCost)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(m.varianceCost)}
                  </td>
                </tr>
              ))}
              <tr className="row-total">
                <td colSpan={2}>Full Year 2027</td>
                <td className="text-right tabular-nums">
                  {formatNumber(forecast.fc27Totals.fyBudgetPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatNumber(forecast.fc27Totals.fyForecastPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(forecast.fc27Totals.fyBudgetCost)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(forecast.fc27Totals.fyForecastCost)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(
                    forecast.fc27Totals.fyForecastCost -
                      forecast.fc27Totals.fyBudgetCost,
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5">
          <MonthlyTrendChart
            monthly={forecast.fc27Monthly}
            title="FC27 Monthly Trajectory"
            subtitle={`${control.view} View · ${control.fcRateMethod === 'Weighted_Avg' ? 'L3M Weighted Rate' : 'L3M Simple Rate'}`}
          />
        </div>
      </div>

      {/* Part B: 2028-2029 P&L and CAPEX Allocation Results */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="section-title">
              {allocYear} P&amp;L &amp; CAPEX Allocation Results
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Five-step conversion from {allocYear} Governance envelope via
              Effective Mix and Implied Person Days.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {mixMismatch && (
              <span className="status-pill status-pill-danger">
                Mix Sum {formatPct(activeAlloc.effectiveMixSum, 2)} ≠ 100%
              </span>
            )}
            <div className="segmented-group" role="group" aria-label="Allocation Year">
              <button
                type="button"
                className={`segmented-btn ${allocYear === 2028 ? 'segmented-btn-active' : ''}`}
                onClick={() => setAllocYear(2028)}
              >
                2028 Plan
              </button>
              <button
                type="button"
                className={`segmented-btn ${allocYear === 2029 ? 'segmented-btn-active' : ''}`}
                onClick={() => setAllocYear(2029)}
              >
                2029 Plan
              </button>
            </div>
          </div>
        </div>

        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Resource Dimension</th>
                <th className="text-right">Eff. Mix %</th>
                <th className="text-right">Gov Cost</th>
                <th className="text-right">Implied PD</th>
                <th className="text-right">P&amp;L Rate</th>
                <th className="text-right">P&amp;L Cost</th>
                <th className="text-left w-24">Share</th>
                <th className="text-right">CAPEX %</th>
                <th className="text-right">CAPEX</th>
                <th className="text-right">Expensed</th>
              </tr>
            </thead>
            <tbody>
              {activeAlloc.rows.map((r) => (
                <tr key={r.dimKey}>
                  <td className="font-medium text-[var(--brand)] whitespace-nowrap">
                    {r.resourceType} · {r.country} · {r.profile}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatPct(r.effectiveMixPct, 2)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.govCost)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatNumber(r.impliedPd, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.pnlRateInflated)}
                  </td>
                  <td className="text-right tabular-nums font-medium text-[var(--brand)]">
                    {formatCHF(r.pnlCost)}
                  </td>
                  <td>
                    <InlineDataBar
                      value={r.pnlCost}
                      max={maxPnl}
                      widthClass="w-20"
                    />
                  </td>
                  <td className="text-right tabular-nums">
                    {formatPct(r.capexPct, 1)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.capexCost)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.expensedCost)}
                  </td>
                </tr>
              ))}
              <tr className="row-total">
                <td>Total {allocYear}</td>
                <td
                  className="text-right tabular-nums"
                  style={mixMismatch ? {color: 'var(--danger)'} : undefined}
                >
                  {formatPct(activeAlloc.effectiveMixSum, 2)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalGovCost)}
                </td>
                <td className="text-right tabular-nums">
                  {formatNumber(activeAlloc.totalImpliedPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(
                    activeAlloc.totalImpliedPd > 0
                      ? activeAlloc.totalPnlCost / activeAlloc.totalImpliedPd
                      : 0,
                  )}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalPnlCost)}
                </td>
                <td />
                <td className="text-right tabular-nums">
                  {formatPct(activeAlloc.weightedCapexPct, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalCapex)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalExpensed)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
