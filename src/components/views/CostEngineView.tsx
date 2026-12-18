import React, {useMemo, useState} from 'react';
import {
  formatCHF,
  formatNumber,
  formatPct,
  formatSignedCHF,
} from '../../engine/formatters';
import {ControlParams, CostEngineSummary} from '../../engine/types';

interface CostEngineViewProps {
  costSummary: CostEngineSummary;
  control: ControlParams;
}

export const CostEngineView: React.FC<CostEngineViewProps> = ({
  costSummary,
  control,
}) => {
  const [onlyInPeriod, setOnlyInPeriod] = useState(true);
  const [viewFilter, setViewFilter] = useState<'ALL' | 'Governance' | 'P&L'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 30;

  const filtered = useMemo(() => {
    return costSummary.rows.filter((r) => {
      if (onlyInPeriod && r.inPeriodFlag === 0) return false;
      if (viewFilter !== 'ALL' && r.view !== viewFilter) return false;
      return true;
    });
  }, [costSummary.rows, onlyInPeriod, viewFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const agg = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        acc.pd += r.pdDays;
        acc.computed += r.computedCost;
        acc.capex += r.capexCost;
        acc.expensed += r.expensedCost;
        acc.delta += r.sourceDelta;
        return acc;
      },
      {pd: 0, computed: 0, capex: 0, expensed: 0, delta: 0},
    );
  }, [filtered]);

  return (
    <div className="view-animate">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Dual-View Cost Engine (Locked Formulas)</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            07_Cost_Engine · Automated calculation ledger isolating Governance
            Standard Cost from P&amp;L Effective Cost, CAPEX, Expensed OPEX, and
            dynamic {control.horizon} window flags.
          </p>
        </div>
        <span className="status-pill status-pill-neutral">
          Read-Only Engine Ledger
        </span>
      </div>

      {/* Controls */}
      <div className="surface-card px-5 py-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="segmented-group" role="group" aria-label="Engine View Filter">
            {(['ALL', 'Governance', 'P&L'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={`segmented-btn ${viewFilter === v ? 'segmented-btn-active' : ''}`}
                onClick={() => {
                  setViewFilter(v);
                  setPage(1);
                }}
              >
                {v === 'ALL' ? 'All Views' : v}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-[12px] text-[var(--brand)]">
            <input
              type="checkbox"
              checked={onlyInPeriod}
              onChange={(e) => {
                setOnlyInPeriod(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>
              In-Period Only (In_Period_Flag = 1 for {control.horizon})
            </span>
          </label>
        </div>

        <div className="text-[12px] text-[var(--muted)] tabular-nums">
          Source vs. Computed Delta:{' '}
          <strong className="text-[var(--brand)]">
            {formatSignedCHF(costSummary.sourceReconciliationDelta, 2)}
          </strong>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="table-card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="text-left">FY / Month</th>
              <th className="text-left">Scen · View</th>
              <th className="text-left">Project</th>
              <th className="text-left">DimKey</th>
              <th className="text-right">PD Days</th>
              <th className="text-right">Unit Rate</th>
              <th className="text-right">Computed Cost</th>
              <th className="text-right">CAPEX %</th>
              <th className="text-right">CAPEX Cost</th>
              <th className="text-right">Expensed OPEX</th>
              <th className="text-right">Src Δ</th>
              <th className="text-center">In Period</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => {
              const isDeltaAnomaly = Math.abs(r.sourceDelta) >= 0.01;
              return (
                <tr key={r.id} className={isDeltaAnomaly ? 'row-anomaly' : ''}>
                  <td className="whitespace-nowrap tabular-nums">
                    {r.effectiveFiscalYear} · {r.monthName}
                  </td>
                  <td className="whitespace-nowrap">
                    {r.scenario} · {r.view}
                  </td>
                  <td className="whitespace-nowrap font-medium text-[var(--brand)]">
                    {r.project}
                  </td>
                  <td className="font-mono text-[12px] text-[var(--muted)] whitespace-nowrap">
                    {r.dimKey}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatNumber(r.pdDays, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.unitRate)}
                  </td>
                  <td className="text-right tabular-nums font-medium text-[var(--brand)]">
                    {formatCHF(r.computedCost, 2)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatPct(r.capexPct, 1)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.capexCost, 2)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.expensedCost, 2)}
                  </td>
                  <td
                    className="text-right tabular-nums"
                    style={
                      isDeltaAnomaly ? {color: 'var(--danger)'} : undefined
                    }
                  >
                    {formatSignedCHF(r.sourceDelta, 2)}
                  </td>
                  <td className="text-center tabular-nums">
                    <span className="status-pill status-pill-neutral">
                      {r.inPeriodFlag}
                    </span>
                  </td>
                </tr>
              );
            })}
            <tr className="row-total">
              <td colSpan={4}>
                Filtered Ledger Totals ({filtered.length.toLocaleString('en-US')}{' '}
                rows)
              </td>
              <td className="text-right tabular-nums">
                {formatNumber(agg.pd, 1)}
              </td>
              <td />
              <td className="text-right tabular-nums">
                {formatCHF(agg.computed, 2)}
              </td>
              <td />
              <td className="text-right tabular-nums">
                {formatCHF(agg.capex, 2)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(agg.expensed, 2)}
              </td>
              <td className="text-right tabular-nums">
                {formatSignedCHF(agg.delta, 2)}
              </td>
              <td />
            </tr>
          </tbody>
        </table>

        <div className="px-4 py-3 bg-[var(--brand-04)] border-t border-[var(--border)] flex items-center justify-between text-[12px]">
          <span className="text-[var(--muted)] tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
