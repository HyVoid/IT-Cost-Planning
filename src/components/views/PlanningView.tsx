import React, {useMemo, useState} from 'react';
import {
  formatCHF,
  formatCHFCompact,
  formatNumber,
  formatPct,
  getMonthName,
} from '../../engine/formatters';
import {
  CostEngineRow,
  ForecastEngineResult,
  MONTH_NAMES,
  Plan2829Input,
} from '../../engine/types';
import {InlineDataBar} from '../shared/FilterBar';

interface PlanningViewProps {
  costRows: CostEngineRow[];
  plan2829: Plan2829Input;
  bu27WeightedCapexPct: number;
  forecast: ForecastEngineResult;
  onUpdatePlan2829: (patch: Partial<Plan2829Input>) => void;
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  costRows,
  plan2829,
  bu27WeightedCapexPct,
  forecast,
  onUpdatePlan2829,
}) => {
  const [selectedCell, setSelectedCell] = useState<{
    project: string;
    monthNum: number;
  } | null>(null);

  const buSummaryByProject = useMemo(() => {
    const map = new Map<
      string,
      {
        project: string;
        govPd: number;
        govCost: number;
        pnlPd: number;
        pnlCost: number;
        pnlCapex: number;
        monthlyGov: number[];
      }
    >();

    for (const r of costRows) {
      if (r.scenario !== 'BU') continue;
      const prev = map.get(r.project) ?? {
        project: r.project,
        govPd: 0,
        govCost: 0,
        pnlPd: 0,
        pnlCost: 0,
        pnlCapex: 0,
        monthlyGov: Array(12).fill(0),
      };
      if (r.view === 'Governance') {
        prev.govPd += r.pdDays;
        prev.govCost += r.computedCost;
        prev.monthlyGov[r.monthNum - 1] += r.computedCost;
      } else {
        prev.pnlPd += r.pdDays;
        prev.pnlCost += r.computedCost;
        prev.pnlCapex += r.capexCost;
      }
      map.set(r.project, prev);
    }

    return Array.from(map.values()).sort((a, b) => b.govCost - a.govCost);
  }, [costRows]);

  const totals = useMemo(() => {
    return buSummaryByProject.reduce(
      (acc, r) => {
        acc.govPd += r.govPd;
        acc.govCost += r.govCost;
        acc.pnlPd += r.pnlPd;
        acc.pnlCost += r.pnlCost;
        acc.pnlCapex += r.pnlCapex;
        for (let i = 0; i < 12; i++) {
          acc.monthlyGov[i] += r.monthlyGov[i];
        }
        return acc;
      },
      {
        govPd: 0,
        govCost: 0,
        pnlPd: 0,
        pnlCost: 0,
        pnlCapex: 0,
        monthlyGov: Array(12).fill(0) as number[],
      },
    );
  }, [buSummaryByProject]);

  const maxGovCost = Math.max(1, ...buSummaryByProject.map((p) => p.govCost));

  const cellBreakdown = useMemo(() => {
    if (!selectedCell) return [];
    return costRows.filter(
      (r) =>
        r.scenario === 'BU' &&
        r.view === 'Governance' &&
        r.project === selectedCell.project &&
        r.monthNum === selectedCell.monthNum,
    );
  }, [costRows, selectedCell]);

  return (
    <div className="view-animate">
      <div className="mb-6">
        <h1 className="page-title">BU27 Budget Baseline &amp; 2028–2029 Planning</h1>
        <p className="text-[13px] text-[var(--muted)] mt-1">
          02_Planning · Edit yellow assumption cells to immediately propagate
          2028–2029 Governance targets into P&amp;L and CAPEX allocations.
        </p>
      </div>

      {/* 2028-2029 Planning Input Card */}
      <section className="surface-card p-6 mb-7" aria-label="2028-2029 Planning Assumptions">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="section-title">2028–2029 Multi-Year Planning Inputs</h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              Direct input entry for Governance PD Cost envelope and annual rate
              inflation. Feeds 08_Forecast_Engine and 04_Forecast automatically.
            </p>
          </div>
          <span className="status-pill status-pill-neutral">
            Live Formula Propagation
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              2028 Total Governance PD Cost (CHF)
            </span>
            <input
              type="number"
              step={50000}
              min={0}
              aria-label="2028 Total Governance PD Cost (CHF)"
              className="editable-input w-full text-right font-semibold"
              value={plan2829.govTotalCost2028}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 0) {
                  onUpdatePlan2829({govTotalCost2028: v});
                }
              }}
            />
            <span className="block text-[11px] text-[var(--muted)] mt-1 tabular-nums">
              Implied 2028 P&amp;L: {formatCHF(forecast.alloc2028.totalPnlCost)} ·
              CAPEX: {formatCHF(forecast.alloc2028.totalCapex)}
            </span>
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              2029 Total Governance PD Cost (CHF)
            </span>
            <input
              type="number"
              step={50000}
              min={0}
              aria-label="2029 Total Governance PD Cost (CHF)"
              className="editable-input w-full text-right font-semibold"
              value={plan2829.govTotalCost2029}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 0) {
                  onUpdatePlan2829({govTotalCost2029: v});
                }
              }}
            />
            <span className="block text-[11px] text-[var(--muted)] mt-1 tabular-nums">
              Implied 2029 P&amp;L: {formatCHF(forecast.alloc2029.totalPnlCost)} ·
              CAPEX: {formatCHF(forecast.alloc2029.totalCapex)}
            </span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
                Gov Inflation % / Yr
              </span>
              <input
                type="number"
                step={0.5}
                aria-label="Annual Governance Rate Inflation Percent"
                className="editable-input w-full text-right"
                value={Number((plan2829.govRateInflationPct * 100).toFixed(2))}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    onUpdatePlan2829({govRateInflationPct: v / 100});
                  }
                }}
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
                P&amp;L Inflation % / Yr
              </span>
              <input
                type="number"
                step={0.5}
                aria-label="Annual P&L Rate Inflation Percent"
                className="editable-input w-full text-right"
                value={Number((plan2829.pnlRateInflationPct * 100).toFixed(2))}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    onUpdatePlan2829({pnlRateInflationPct: v / 100});
                  }
                }}
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              2028 CAPEX % Override (Blank = BU27 {formatPct(bu27WeightedCapexPct, 1)})
            </span>
            <input
              type="number"
              step={1}
              min={0}
              max={100}
              placeholder="Inherit BU27 mix"
              aria-label="2028 CAPEX Percentage Override"
              className="editable-input w-full text-right"
              value={
                plan2829.capexPct2028Override === null
                  ? ''
                  : Number((plan2829.capexPct2028Override * 100).toFixed(1))
              }
              onChange={(e) => {
                if (e.target.value.trim() === '') {
                  onUpdatePlan2829({capexPct2028Override: null});
                } else {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    onUpdatePlan2829({
                      capexPct2028Override: Math.max(0, Math.min(1, v / 100)),
                    });
                  }
                }
              }}
            />
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              2029 CAPEX % Override (Blank = BU27 {formatPct(bu27WeightedCapexPct, 1)})
            </span>
            <input
              type="number"
              step={1}
              min={0}
              max={100}
              placeholder="Inherit BU27 mix"
              aria-label="2029 CAPEX Percentage Override"
              className="editable-input w-full text-right"
              value={
                plan2829.capexPct2029Override === null
                  ? ''
                  : Number((plan2829.capexPct2029Override * 100).toFixed(1))
              }
              onChange={(e) => {
                if (e.target.value.trim() === '') {
                  onUpdatePlan2829({capexPct2029Override: null});
                } else {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    onUpdatePlan2829({
                      capexPct2029Override: Math.max(0, Math.min(1, v / 100)),
                    });
                  }
                }
              }}
            />
          </label>
        </div>
      </section>

      {/* BU27 Budget Baseline by Project */}
      <section className="mb-7">
        <div className="mb-3">
          <h2 className="section-title">BU27 Full-Year Portfolio Baseline</h2>
          <p className="text-[12px] text-[var(--muted)]">
            Dual-view summary comparing Governance Standard Cost against P&amp;L
            Effective Cost, CAPEX, and Expensed OPEX.
          </p>
        </div>
        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Project</th>
                <th className="text-right">Gov PD</th>
                <th className="text-right">Gov Cost</th>
                <th className="text-left w-28">Gov Weight</th>
                <th className="text-right">P&amp;L PD</th>
                <th className="text-right">P&amp;L Cost</th>
                <th className="text-right">P&amp;L CAPEX</th>
                <th className="text-right">P&amp;L Expensed</th>
                <th className="text-right">CAPEX %</th>
              </tr>
            </thead>
            <tbody>
              {buSummaryByProject.map((p) => {
                const capexPct = p.pnlCost > 0 ? p.pnlCapex / p.pnlCost : 0;
                return (
                  <tr key={p.project}>
                    <td className="font-medium text-[var(--brand)]">
                      {p.project}
                    </td>
                    <td className="text-right tabular-nums">
                      {formatNumber(p.govPd, 1)}
                    </td>
                    <td className="text-right tabular-nums font-medium">
                      {formatCHF(p.govCost)}
                    </td>
                    <td>
                      <InlineDataBar value={p.govCost} max={maxGovCost} widthClass="w-24" />
                    </td>
                    <td className="text-right tabular-nums">
                      {formatNumber(p.pnlPd, 1)}
                    </td>
                    <td className="text-right tabular-nums font-medium">
                      {formatCHF(p.pnlCost)}
                    </td>
                    <td className="text-right tabular-nums">
                      {formatCHF(p.pnlCapex)}
                    </td>
                    <td className="text-right tabular-nums">
                      {formatCHF(p.pnlCost - p.pnlCapex)}
                    </td>
                    <td className="text-right tabular-nums">
                      {formatPct(capexPct, 1)}
                    </td>
                  </tr>
                );
              })}
              <tr className="row-total">
                <td>Total BU27 Portfolio</td>
                <td className="text-right tabular-nums">
                  {formatNumber(totals.govPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(totals.govCost)}
                </td>
                <td />
                <td className="text-right tabular-nums">
                  {formatNumber(totals.pnlPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(totals.pnlCost)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(totals.pnlCapex)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(totals.pnlCost - totals.pnlCapex)}
                </td>
                <td className="text-right tabular-nums">
                  {formatPct(
                    totals.pnlCost > 0 ? totals.pnlCapex / totals.pnlCost : 0,
                    1,
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Monthly Phasing Matrix */}
      <section>
        <div className="mb-3">
          <h2 className="section-title">BU27 Governance Monthly Phasing Matrix</h2>
          <p className="text-[12px] text-[var(--muted)]">
            Click any project-month cell to inspect underlying resource streams
            and standard rates.
          </p>
        </div>
        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Project</th>
                {MONTH_NAMES.map((m) => (
                  <th key={m} className="text-right">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buSummaryByProject.map((p) => (
                <tr key={p.project}>
                  <td className="font-medium text-[var(--brand)] whitespace-nowrap">
                    {p.project}
                  </td>
                  {p.monthlyGov.map((val, idx) => {
                    const isSelected =
                      selectedCell?.project === p.project &&
                      selectedCell?.monthNum === idx + 1;
                    return (
                      <td key={idx} className="p-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCell({
                              project: p.project,
                              monthNum: idx + 1,
                            })
                          }
                          aria-label={`Inspect ${p.project} ${MONTH_NAMES[idx]} budget`}
                          className="matrix-cell-btn"
                          style={
                            isSelected
                              ? {
                                  backgroundColor: 'var(--accent)',
                                  color: 'var(--surface)',
                                }
                              : undefined
                          }
                        >
                          {formatCHFCompact(val).replace('CHF ', '')}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="row-total">
                <td>Monthly Total</td>
                {totals.monthlyGov.map((v, i) => (
                  <td key={i} className="text-right tabular-nums">
                    {formatCHFCompact(v).replace('CHF ', '')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {selectedCell && (
          <div className="insight-block mt-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-[12px] font-semibold text-[var(--brand)]">
                Resource Stream Breakdown: {selectedCell.project} ·{' '}
                {getMonthName(selectedCell.monthNum)} 2027 (BU Governance)
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedCell(null)}
              >
                Clear Selection
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {cellBreakdown.map((r) => (
                <div
                  key={r.id}
                  className="bg-[var(--surface)] rounded-[var(--radius-sm)] p-3 shadow-sm"
                >
                  <div className="text-[12px] font-semibold text-[var(--brand)]">
                    {r.resourceType} · {r.country} · {r.profile}
                  </div>
                  <div className="text-[12px] text-[var(--muted)] mt-1 tabular-nums">
                    {formatNumber(r.pdDays, 1)} PD × {formatCHF(r.unitRate)} ={' '}
                    <strong className="text-[var(--brand)]">
                      {formatCHF(r.computedCost)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
