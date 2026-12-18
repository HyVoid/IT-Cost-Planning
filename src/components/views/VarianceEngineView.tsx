import React from 'react';
import {
  formatCHF,
  formatNumber,
  formatSignedCHF,
} from '../../engine/formatters';
import {ControlParams, VarianceEngineResult} from '../../engine/types';

interface VarianceEngineViewProps {
  variance: VarianceEngineResult;
  control: ControlParams;
}

export const VarianceEngineView: React.FC<VarianceEngineViewProps> = ({
  variance,
  control,
}) => {
  return (
    <div className="view-animate">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Chain Substitution Engine (tbl_Bridge_Calc)</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            09_Variance_Engine · Row-level intermediate bridge states (S0 through
            S5) and hierarchical BU fallback rates for {control.horizon} ·{' '}
            {control.view} ({variance.comparisonLabel} vs. BU27).
          </p>
        </div>
        <span className="status-pill status-pill-neutral">
          Residual: {formatCHF(variance.residual, 2)}
        </span>
      </div>

      {/* Bridge Equation Summary Bar */}
      <div className="insight-block mb-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
          Zero-Residual Chain Substitution Verification
        </div>
        <div className="text-[12px] text-[var(--brand)] tabular-nums flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <strong>S0 (BU27):</strong> {formatCHF(variance.s0)}
          </span>
          <span>
            <strong>ΔVol:</strong> {formatSignedCHF(variance.deltaVolume)}
          </span>
          <span>
            <strong>ΔIE:</strong> {formatSignedCHF(variance.deltaIE)}
          </span>
          <span>
            <strong>ΔCty:</strong> {formatSignedCHF(variance.deltaCountry)}
          </span>
          <span>
            <strong>ΔProf:</strong> {formatSignedCHF(variance.deltaProfile)}
          </span>
          <span>
            <strong>ΔRate:</strong> {formatSignedCHF(variance.deltaRate)}
          </span>
          <span>
            <strong>S5 ({variance.comparisonLabel}):</strong>{' '}
            {formatCHF(variance.s5)}
          </span>
        </div>
      </div>

      {/* tbl_Bridge_Calc Table */}
      <div className="table-card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="text-left">DimKey</th>
              <th className="text-right">BU PD</th>
              <th className="text-right">{variance.comparisonLabel} PD</th>
              <th className="text-right">R_BU (IE)</th>
              <th className="text-right">R_BU (Cty)</th>
              <th className="text-right">R_BU (Cell)</th>
              <th className="text-left">Rate Source</th>
              <th className="text-right">S0 (BU)</th>
              <th className="text-right">S1 (Vol)</th>
              <th className="text-right">S2 (IE)</th>
              <th className="text-right">S3 (Cty)</th>
              <th className="text-right">S4 (Prof)</th>
              <th className="text-right">S5 ({variance.comparisonLabel})</th>
            </tr>
          </thead>
          <tbody>
            {variance.rows.map((r) => {
              const usedFallback = r.fallbackTier !== 'BU_Actual';
              return (
                <tr key={r.dimKey}>
                  <td className="font-mono text-[12px] font-medium text-[var(--brand)] whitespace-nowrap">
                    {r.dimKey}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatNumber(r.buPd, 1)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatNumber(r.compPd, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.rateBuIe, 0)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(r.rateBuCty, 0)}
                  </td>
                  <td className="text-right tabular-nums font-medium">
                    {formatCHF(r.rateBuCell, 0)}
                  </td>
                  <td>
                    <span
                      className={`status-pill ${
                        usedFallback
                          ? 'status-pill-accent'
                          : 'status-pill-neutral'
                      }`}
                    >
                      {r.fallbackTier.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.s0, 0)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.s1, 0)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.s2, 0)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.s3, 0)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatCHF(r.s4, 0)}
                  </td>
                  <td className="text-right tabular-nums font-semibold text-[var(--brand)]">
                    {formatCHF(r.s5, 0)}
                  </td>
                </tr>
              );
            })}
            <tr className="row-total">
              <td>Total Bridge States</td>
              <td className="text-right tabular-nums">
                {formatNumber(variance.totalBuPd, 1)}
              </td>
              <td className="text-right tabular-nums">
                {formatNumber(variance.totalCompPd, 1)}
              </td>
              <td colSpan={4} />
              <td className="text-right tabular-nums">
                {formatCHF(variance.s0, 0)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(variance.s1, 0)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(variance.s2, 0)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(variance.s3, 0)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(variance.s4, 0)}
              </td>
              <td className="text-right tabular-nums">
                {formatCHF(variance.s5, 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
