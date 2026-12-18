import React, {useState} from 'react';
import {
  formatCHF,
  formatNumber,
  formatPct,
  getMonthName,
} from '../../engine/formatters';
import {ControlParams, ForecastEngineResult} from '../../engine/types';

interface ForecastEngineViewProps {
  forecast: ForecastEngineResult;
  control: ControlParams;
}

export const ForecastEngineView: React.FC<ForecastEngineViewProps> = ({
  forecast,
  control,
}) => {
  const [diagView, setDiagView] = useState<'P&L' | 'Governance'>(control.view);
  const [allocYear, setAllocYear] = useState<2028 | 2029>(2028);

  const filteredDiag = forecast.l3mDiagnostics.filter(
    (d) => d.view === diagView,
  );
  const activeAlloc =
    allocYear === 2028 ? forecast.alloc2028 : forecast.alloc2029;

  return (
    <div className="view-animate">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Forecast Calculation Engine (L3M &amp; 28–29)</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            08_Forecast_Engine · Transparent diagnostics for Part A (Auto
            Cut-off Month = {getMonthName(forecast.autoLastAcMonth)}, Active
            L3M Window = {getMonthName(forecast.l3mStartMonth)}–
            {getMonthName(forecast.effectiveCutoffMonth)}, Span ={' '}
            {forecast.l3mSpanMonths}) and Part B (5-step Governance-to-P&amp;L
            allocation).
          </p>
        </div>
        <span className="status-pill status-pill-neutral">
          Read-Only Engine Ledger
        </span>
      </div>

      {/* Part A: L3M Rolling Window Diagnostics */}
      <section className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="section-title">
              Part A: FC27 L3M Rolling Window Diagnostics
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Active rate mode:{' '}
              {control.fcRateMethod === 'Weighted_Avg'
                ? 'Weighted Average (ΣCost / ΣPD)'
                : 'Simple Arithmetic Average of non-zero months'}
              . Zero-PD keys automatically fall back to BU27 rate.
            </p>
          </div>
          <div className="segmented-group" role="group" aria-label="L3M Diagnostic View">
            <button
              type="button"
              className={`segmented-btn ${diagView === 'P&L' ? 'segmented-btn-active' : ''}`}
              onClick={() => setDiagView('P&L')}
            >
              P&amp;L Streams
            </button>
            <button
              type="button"
              className={`segmented-btn ${diagView === 'Governance' ? 'segmented-btn-active' : ''}`}
              onClick={() => setDiagView('Governance')}
            >
              Governance Streams
            </button>
          </div>
        </div>

        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Project</th>
                <th className="text-left">DimKey</th>
                <th className="text-right">L3M Total PD</th>
                <th className="text-right">L3M Avg PD/Mo</th>
                <th className="text-right">Weighted Rate</th>
                <th className="text-right">Simple Rate</th>
                <th className="text-right">Selected FC Rate</th>
                <th className="text-right">L3M CAPEX %</th>
                <th className="text-left">Fallback</th>
              </tr>
            </thead>
            <tbody>
              {filteredDiag.map((d) => (
                <tr key={`${d.view}-${d.fullKey}`}>
                  <td className="font-medium text-[var(--brand)] whitespace-nowrap">
                    {d.project}
                  </td>
                  <td className="font-mono text-[12px] text-[var(--muted)] whitespace-nowrap">
                    {d.dimKey}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatNumber(d.l3mTotalPd, 1)}
                  </td>
                  <td className="text-right tabular-nums font-medium">
                    {formatNumber(d.l3mAvgPd, 2)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(d.l3mWeightedRate, 0)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(d.l3mSimpleRate, 0)}
                  </td>
                  <td className="text-right tabular-nums font-semibold text-[var(--brand)]">
                    {formatCHF(d.selectedFcRate, 0)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatPct(d.l3mWeightedCapexPct, 1)}
                  </td>
                  <td>
                    <span
                      className={`status-pill ${
                        d.usedBuFallback
                          ? 'status-pill-accent'
                          : 'status-pill-neutral'
                      }`}
                    >
                      {d.usedBuFallback ? 'BU27 Fallback' : 'L3M Active'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part B: 5-Step Governance-to-P&L Allocation Chain */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="section-title">
              Part B: {allocYear} Five-Step Governance-to-P&amp;L Transformation Chain
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Step 1 Effective Mix → Step 2 Gov Cost → Step 3 Implied PD → Step
              4 P&amp;L Cost ({control.rateBasis2829}) → Step 5 CAPEX / OPEX.
            </p>
          </div>
          <div className="segmented-group" role="group" aria-label="Engine Allocation Year">
            <button
              type="button"
              className={`segmented-btn ${allocYear === 2028 ? 'segmented-btn-active' : ''}`}
              onClick={() => setAllocYear(2028)}
            >
              2028 Engine
            </button>
            <button
              type="button"
              className={`segmented-btn ${allocYear === 2029 ? 'segmented-btn-active' : ''}`}
              onClick={() => setAllocYear(2029)}
            >
              2029 Engine
            </button>
          </div>
        </div>

        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">DimKey</th>
                <th className="text-right">1. Eff. Mix</th>
                <th className="text-right">2. Gov Cost</th>
                <th className="text-right">Inflated Gov Rate</th>
                <th className="text-right">3. Implied PD</th>
                <th className="text-right">Inflated P&amp;L Rate</th>
                <th className="text-right">4. P&amp;L Cost</th>
                <th className="text-right">5a. CAPEX</th>
                <th className="text-right">5b. Expensed</th>
              </tr>
            </thead>
            <tbody>
              {activeAlloc.rows.map((r) => (
                <tr key={r.dimKey}>
                  <td className="font-mono text-[12px] text-[var(--brand)] whitespace-nowrap">
                    {r.dimKey}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatPct(r.effectiveMixPct, 2)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.govCost)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.govRateInflated, 1)}
                  </td>
                  <td className="text-right tabular-nums font-medium">
                    {formatNumber(r.impliedPd, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.pnlRateInflated, 1)}
                  </td>
                  <td className="text-right tabular-nums font-semibold text-[var(--brand)]">
                    {formatCHF(r.pnlCost)}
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
                <td>Total {allocYear} Engine</td>
                <td className="text-right tabular-nums">
                  {formatPct(activeAlloc.effectiveMixSum, 2)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalGovCost)}
                </td>
                <td />
                <td className="text-right tabular-nums">
                  {formatNumber(activeAlloc.totalImpliedPd, 1)}
                </td>
                <td />
                <td className="text-right tabular-nums">
                  {formatCHF(activeAlloc.totalPnlCost)}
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
