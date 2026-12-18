import React from 'react';
import {AuditReport, SheetId} from '../../engine/types';

interface DataCheckViewProps {
  audit: AuditReport;
  onNavigate: (sheet: SheetId) => void;
}

export const DataCheckView: React.FC<DataCheckViewProps> = ({
  audit,
  onNavigate,
}) => {
  return (
    <div className="view-animate">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Automated Data Audit &amp; Reconciliation</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            10_Data_Check · Six continuous financial integrity controls verified
            across all input tables and calculation engines.
          </p>
        </div>

        <span
          className={`status-pill ${
            audit.overallStatus === 'FAIL'
              ? 'status-pill-danger'
              : audit.overallStatus === 'WARN'
                ? 'status-pill-accent'
                : 'status-pill-ok'
          }`}
        >
          {audit.bannerText}
        </span>
      </div>

      {/* Audit Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
        <div className="surface-card p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Checks Passed
          </div>
          <div className="kpi-value mt-2">{audit.passCount} / 6</div>
          <div className="text-[12px] text-[var(--muted)] mt-1">
            Within financial tolerance
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Warnings
          </div>
          <div className="kpi-value mt-2">{audit.warnCount}</div>
          <div className="text-[12px] text-[var(--muted)] mt-1">
            Dimension mapping notices
          </div>
        </div>

        <div
          className="surface-card p-5"
          style={
            audit.failCount > 0
              ? {backgroundColor: 'var(--anomaly-bg)'}
              : undefined
          }
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Blocking Failures
          </div>
          <div
            className="kpi-value mt-2"
            style={audit.failCount > 0 ? {color: 'var(--danger)'} : undefined}
          >
            {audit.failCount}
          </div>
          <div
            className="text-[12px] mt-1"
            style={{
              color: audit.failCount > 0 ? 'var(--danger)' : 'var(--muted)',
              fontWeight: audit.failCount > 0 ? 600 : 400,
            }}
          >
            {audit.failCount > 0
              ? 'Action required before executive sign-off'
              : 'Zero blocking anomalies'}
          </div>
        </div>
      </div>

      {/* Six-Rule Audit Matrix */}
      <div className="table-card overflow-x-auto mb-7">
        <table className="data-table">
          <thead>
            <tr>
              <th className="text-left">Code</th>
              <th className="text-left">Audit Control</th>
              <th className="text-left">Tolerance</th>
              <th className="text-right">Measured Value</th>
              <th className="text-left">Severity</th>
              <th className="text-left">Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {audit.checks.map((chk) => {
              const isFail = chk.status === 'FAIL';
              const isWarn = chk.status === 'WARN';
              return (
                <tr key={chk.code} className={isFail ? 'row-anomaly' : ''}>
                  <td className="font-mono font-semibold text-[var(--brand)] whitespace-nowrap">
                    {chk.code}
                  </td>
                  <td>
                    <div className="font-semibold text-[var(--brand)]">
                      {chk.title}
                    </div>
                    <div className="text-[12px] text-[var(--muted)] mt-0.5">
                      {chk.ruleDescription}
                    </div>
                  </td>
                  <td className="font-mono text-[12px] text-[var(--muted)] whitespace-nowrap">
                    {chk.toleranceLabel}
                  </td>
                  <td
                    className="text-right tabular-nums font-medium whitespace-nowrap"
                    style={isFail ? {color: 'var(--danger)'} : undefined}
                  >
                    {chk.measuredValue}
                  </td>
                  <td className="text-[var(--muted)]">{chk.severity}</td>
                  <td>
                    <span
                      className={`status-pill ${
                        isFail
                          ? 'status-pill-danger'
                          : isWarn
                            ? 'status-pill-accent'
                            : 'status-pill-ok'
                      }`}
                    >
                      {chk.status}
                    </span>
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn-secondary py-1 px-2.5 text-[11px]"
                      onClick={() => onNavigate(chk.fixSheet)}
                    >
                      Open {chk.fixSheet}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detailed Diagnostics for Any Non-PASS Check */}
      {audit.checks.some((c) => c.details.length > 0) ? (
        <div className="space-y-4">
          {audit.checks
            .filter((c) => c.details.length > 0)
            .map((c) => (
              <div
                key={`detail-${c.code}`}
                className="surface-card p-5"
                style={
                  c.status === 'FAIL'
                    ? {backgroundColor: 'var(--anomaly-bg)'}
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h3 className="text-[14px] font-semibold text-[var(--brand)]">
                    {c.code} Diagnostic Findings — {c.title}
                  </h3>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onNavigate(c.fixSheet)}
                  >
                    Go to {c.fixSheet}
                  </button>
                </div>
                <ul className="list-disc pl-5 text-[12px] space-y-1 text-[var(--body-text)]">
                  {c.details.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      ) : (
        <div className="insight-block">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
            Audit Sign-Off Ready
          </div>
          <p className="text-[13px] text-[var(--brand)]">
            All six automated reconciliation controls pass within tolerance.
            Source costs, five-factor chain substitution bridge, L3M rolling
            forecast continuity, and 2028–2029 allocation mix totals are fully
            balanced.
          </p>
        </div>
      )}
    </div>
  );
};
