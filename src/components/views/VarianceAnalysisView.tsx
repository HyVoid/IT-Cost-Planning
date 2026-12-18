import React, {useState} from 'react';
import {
  formatCHF,
  formatNumber,
  formatSignedCHF,
  formatSignedPct,
} from '../../engine/formatters';
import {ControlParams, VarianceEngineResult} from '../../engine/types';
import {WaterfallChart} from '../shared/Charts';
import {FilterBar, InlineDataBar} from '../shared/FilterBar';

interface VarianceAnalysisViewProps {
  control: ControlParams;
  projects: string[];
  countries: string[];
  onControlChange: (patch: Partial<ControlParams>) => void;
  variance: VarianceEngineResult;
}

export const VarianceAnalysisView: React.FC<VarianceAnalysisViewProps> = ({
  control,
  projects,
  countries,
  onControlChange,
  variance,
}) => {
  const [drillMode, setDrillMode] = useState<'project' | 'country'>('project');

  const bridgeSummary = [
    {
      step: 'S0',
      label: 'BU27 Budget Baseline',
      formula: 'Σ (V_BU × R_BU)',
      impact: null as number | null,
      cumulative: variance.s0,
    },
    {
      step: 'S1 − S0',
      label: '1. PD Volume Impact',
      formula: 'C_BU × (V_AC / V_BU) − C_BU',
      impact: variance.deltaVolume,
      cumulative: variance.s1,
    },
    {
      step: 'S2 − S1',
      label: '2. Internal / External Mix',
      formula: 'Σ (V_e,AC × R̄_e,BU) − S1',
      impact: variance.deltaIE,
      cumulative: variance.s2,
    },
    {
      step: 'S3 − S2',
      label: '3. Country Mix Impact',
      formula: 'Σ (V_e,c,AC × R̄_e,c,BU) − S2',
      impact: variance.deltaCountry,
      cumulative: variance.s3,
    },
    {
      step: 'S4 − S3',
      label: '4. Resource Profile Mix',
      formula: 'Σ (V_e,c,p,AC × R_e,c,p,BU) − S3',
      impact: variance.deltaProfile,
      cumulative: variance.s4,
    },
    {
      step: 'S5 − S4',
      label: '5. Unit Rate Impact',
      formula: 'C_AC − S4',
      impact: variance.deltaRate,
      cumulative: variance.s5,
    },
    {
      step: 'S5',
      label: `${variance.comparisonLabel} Total (${control.view})`,
      formula: 'Σ (V_AC × R_AC)',
      impact: variance.totalVariance,
      cumulative: variance.s5,
    },
  ];

  const maxDelta = Math.max(
    1,
    Math.abs(variance.deltaVolume),
    Math.abs(variance.deltaIE),
    Math.abs(variance.deltaCountry),
    Math.abs(variance.deltaProfile),
    Math.abs(variance.deltaRate),
  );

  const drillRows =
    drillMode === 'project' ? variance.byProject : variance.byCountry;

  return (
    <div className="view-animate">
      <div className="mb-6">
        <h1 className="page-title">Five-Factor Variance Analysis</h1>
        <p className="text-[13px] text-[var(--muted)] mt-1">
          03_Variance_Analysis · Zero-residual chain substitution decomposing{' '}
          {variance.comparisonLabel} vs. BU27 across Volume, Internal/External,
          Country, Profile, and Unit Rate.
        </p>
      </div>

      <FilterBar
        control={control}
        projects={projects}
        countries={countries}
        onChange={onControlChange}
      />

      {/* Primary Table + Waterfall Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-7">
        <div className="xl:col-span-7 table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Stage</th>
                <th className="text-left">Variance Driver</th>
                <th className="text-right">Impact (CHF)</th>
                <th className="text-left w-24">Magnitude</th>
                <th className="text-right">Bridge Level</th>
              </tr>
            </thead>
            <tbody>
              {bridgeSummary.map((row, idx) => {
                const isBoundary = idx === 0 || idx === bridgeSummary.length - 1;
                return (
                  <tr key={row.step} className={isBoundary ? 'row-total' : ''}>
                    <td className="font-mono text-[12px] text-[var(--muted)]">
                      {row.step}
                    </td>
                    <td>
                      <div className="font-medium text-[var(--brand)]">
                        {row.label}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] font-mono">
                        {row.formula}
                      </div>
                    </td>
                    <td className="text-right tabular-nums font-medium">
                      {row.impact === null
                        ? '—'
                        : formatSignedCHF(row.impact, 0)}
                    </td>
                    <td>
                      {row.impact !== null && !isBoundary ? (
                        <InlineDataBar
                          value={row.impact}
                          max={maxDelta}
                          widthClass="w-20"
                        />
                      ) : null}
                    </td>
                    <td className="text-right tabular-nums font-semibold text-[var(--brand)]">
                      {formatCHF(row.cumulative, 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="px-4 py-3 bg-[var(--brand-04)] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="text-[var(--muted)]">
              Mathematical Closure Identity: ΔVol + ΔIE + ΔCty + ΔProf + ΔRate =
              S5 − S0
            </span>
            <span className="tabular-nums font-semibold text-[var(--brand)]">
              Residual: {formatCHF(variance.residual, 2)}
            </span>
          </div>
        </div>

        <div className="xl:col-span-5">
          <WaterfallChart
            steps={variance.waterfall}
            title="Bridge Visualization"
            subtitle={`${control.horizon} · ${control.view} · BU27 to ${variance.comparisonLabel}`}
          />
        </div>
      </div>

      {/* Dimensional Drilldown Table */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="section-title">
              Detailed Five-Factor Breakdown by{' '}
              {drillMode === 'project' ? 'Project' : 'Country'}
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Independent chain substitution executed per entity; every row
              closes with zero residual.
            </p>
          </div>
          <div className="segmented-group" role="group" aria-label="Drilldown Dimension">
            <button
              type="button"
              className={`segmented-btn ${drillMode === 'project' ? 'segmented-btn-active' : ''}`}
              onClick={() => setDrillMode('project')}
            >
              By Project
            </button>
            <button
              type="button"
              className={`segmented-btn ${drillMode === 'country' ? 'segmented-btn-active' : ''}`}
              onClick={() => setDrillMode('country')}
            >
              By Country
            </button>
          </div>
        </div>

        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">
                  {drillMode === 'project' ? 'Project' : 'Country'}
                </th>
                <th className="text-right">BU27 PD</th>
                <th className="text-right">{variance.comparisonLabel} PD</th>
                <th className="text-right">BU27 Cost</th>
                <th className="text-right">{variance.comparisonLabel} Cost</th>
                <th className="text-right">Total Var</th>
                <th className="text-right">Var %</th>
                <th className="text-right">Volume</th>
                <th className="text-right">Int/Ext</th>
                <th className="text-right">Country</th>
                <th className="text-right">Profile</th>
                <th className="text-right">Rate</th>
              </tr>
            </thead>
            <tbody>
              {drillRows.map((item) => (
                <tr key={item.key}>
                  <td className="font-medium text-[var(--brand)] whitespace-nowrap">
                    {item.key}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatNumber(item.buPd, 1)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatNumber(item.compPd, 1)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatCHF(item.buCost)}
                  </td>
                  <td className="text-right tabular-nums font-medium">
                    {formatCHF(item.compCost)}
                  </td>
                  <td className="text-right tabular-nums font-semibold text-[var(--brand)]">
                    {formatSignedCHF(item.totalVariance)}
                  </td>
                  <td className="text-right tabular-nums text-[var(--muted)]">
                    {formatSignedPct(item.variancePct)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(item.deltaVolume)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(item.deltaIE)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(item.deltaCountry)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(item.deltaProfile)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatSignedCHF(item.deltaRate)}
                  </td>
                </tr>
              ))}
              <tr className="row-total">
                <td>Total Portfolio</td>
                <td className="text-right tabular-nums">
                  {formatNumber(variance.totalBuPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatNumber(variance.totalCompPd, 1)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(variance.s0)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCHF(variance.s5)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.totalVariance)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedPct(variance.totalVariancePct)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.deltaVolume)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.deltaIE)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.deltaCountry)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.deltaProfile)}
                </td>
                <td className="text-right tabular-nums">
                  {formatSignedCHF(variance.deltaRate)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
