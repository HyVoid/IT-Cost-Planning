import React, {useState} from 'react';
import {formatPct, makeDimKey} from '../../engine/formatters';
import {
  ControlParams,
  DimMasterRow,
  FcRateMethod,
  ForecastEngineResult,
  HorizonMode,
  MONTH_NAMES,
  MixOverrideRow,
  RateBasis2829,
  ResourceType,
  ViewMode,
} from '../../engine/types';

interface ParametersViewProps {
  control: ControlParams;
  dimMaster: DimMasterRow[];
  validProjects: string[];
  mixOverrides: MixOverrideRow[];
  forecast: ForecastEngineResult;
  onControlChange: (patch: Partial<ControlParams>) => void;
  onUpdateDimMaster: (id: string, patch: Partial<DimMasterRow>) => void;
  onAddDimMaster: (row: DimMasterRow) => void;
  onAddProject: (projectName: string) => void;
  onUpdateMixOverride: (
    dimKey: string,
    year: 2028 | 2029,
    value: number | null,
  ) => void;
  onNormalizeMix: (year: 2028 | 2029) => void;
  onClearMixOverrides: (year: 2028 | 2029) => void;
}

export const ParametersView: React.FC<ParametersViewProps> = ({
  control,
  dimMaster,
  validProjects,
  mixOverrides,
  forecast,
  onControlChange,
  onUpdateDimMaster,
  onAddDimMaster,
  onAddProject,
  onUpdateMixOverride,
  onNormalizeMix,
  onClearMixOverrides,
}) => {
  const [newCountry, setNewCountry] = useState('');
  const [newProfile, setNewProfile] = useState('Senior');
  const [newResType, setNewResType] = useState<ResourceType>('External');
  const [newGovRate, setNewGovRate] = useState(1400);
  const [newPnlRate, setNewPnlRate] = useState(1340);
  const [newProjectName, setNewProjectName] = useState('');

  const handleAddDim = (e: React.FormEvent) => {
    e.preventDefault();
    const countryCode = newCountry.trim().toUpperCase();
    const profileLabel = newProfile.trim();
    if (!countryCode || !profileLabel) return;
    onAddDimMaster({
      id: `dm-${Date.now()}`,
      resourceType: newResType,
      country: countryCode,
      profile: profileLabel,
      govStdRate: newGovRate,
      pnlEffRate: newPnlRate,
      custom2829PnlRate: Math.round(newPnlRate * 1.03),
      defaultCapexPct: 0.6,
    });
    setNewCountry('');
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newProjectName.trim();
    if (!name || validProjects.includes(name)) return;
    onAddProject(name);
    setNewProjectName('');
  };

  const sum28 = forecast.alloc2028.effectiveMixSum;
  const sum29 = forecast.alloc2029.effectiveMixSum;
  const sum28Invalid = Math.abs(sum28 - 1) >= 0.0001;
  const sum29Invalid = Math.abs(sum29 - 1) >= 0.0001;

  return (
    <div className="view-animate">
      <div className="mb-6">
        <h1 className="page-title">Parameters, Master Data &amp; Mix Overrides</h1>
        <p className="text-[13px] text-[var(--muted)] mt-1">
          06_Parameters · Maintain global control switches (tbl_Control),
          fallback standard rate cards (tbl_Dim_Master), and 2028–2029 resource
          mix overrides.
        </p>
      </div>

      {/* Section 1: Global Control Parameters */}
      <section className="surface-card p-6 mb-7">
        <h2 className="section-title mb-4">
          1. Global Control Switches (tbl_Control)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              p_ReportMonth
            </span>
            <select
              aria-label="Control Report Month"
              className="editable-input w-full"
              value={control.reportMonth}
              onChange={(e) =>
                onControlChange({reportMonth: Number(e.target.value)})
              }
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {idx + 1} — {m} 2027
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              p_View
            </span>
            <select
              aria-label="Control Analysis View"
              className="editable-input w-full"
              value={control.view}
              onChange={(e) =>
                onControlChange({view: e.target.value as ViewMode})
              }
            >
              <option value="Governance">Governance (Standard Rate)</option>
              <option value="P&L">P&amp;L (Effective Rate &amp; CAPEX)</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              p_Horizon
            </span>
            <select
              aria-label="Control Reporting Horizon"
              className="editable-input w-full"
              value={control.horizon}
              onChange={(e) =>
                onControlChange({horizon: e.target.value as HorizonMode})
              }
            >
              <option value="MTD">MTD (Single Report Month)</option>
              <option value="YTD">YTD (Jan through Report Month)</option>
              <option value="Full Year">Full Year (BU27 vs. FC27)</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              p_FC_RateMethod
            </span>
            <select
              aria-label="FC27 Rate Calculation Method"
              className="editable-input w-full"
              value={control.fcRateMethod}
              onChange={(e) =>
                onControlChange({
                  fcRateMethod: e.target.value as FcRateMethod,
                })
              }
            >
              <option value="Weighted_Avg">Weighted Average (Recommended)</option>
              <option value="Simple_Avg">Simple Arithmetic Mean</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5">
              p_2829_RateBasis
            </span>
            <select
              aria-label="2028-2029 Rate Basis"
              className="editable-input w-full"
              value={control.rateBasis2829}
              onChange={(e) =>
                onControlChange({
                  rateBasis2829: e.target.value as RateBasis2829,
                })
              }
            >
              <option value="BU27_Rate">BU27 Effective Rate</option>
              <option value="FC27_L3M_Rate">FC27 L3M Run-Rate</option>
              <option value="Custom_Param">Custom Parameter Rate Card</option>
            </select>
          </label>

          <label className="flex items-center gap-3 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={control.yearMapping2026To2027}
              onChange={(e) =>
                onControlChange({yearMapping2026To2027: e.target.checked})
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span className="text-[13px] text-[var(--brand)] font-medium">
              Auto-map 2026 source dates to FY2027
            </span>
          </label>
        </div>
      </section>

      {/* Section 2: 2028-2029 Resource Mix Override Table */}
      <section className="mb-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="section-title">
              2. 2028–2029 Resource Mix Override Table (tbl_Param_Mix_Override)
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Leave override blank to inherit BU27 Governance mix automatically.
              Effective Mix totals must equal 100.00% (verified by CHK-04).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNormalizeMix(2028)}
            >
              Normalize 2028 to 100%
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClearMixOverrides(2028)}
            >
              Reset 2028 Overrides
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNormalizeMix(2029)}
            >
              Normalize 2029 to 100%
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClearMixOverrides(2029)}
            >
              Reset 2029 Overrides
            </button>
          </div>
        </div>

        <div className="table-card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">Dimension Key</th>
                <th className="text-right">BU27 Auto Mix %</th>
                <th className="text-right">2028 Override %</th>
                <th className="text-right">2028 Effective %</th>
                <th className="text-right">2029 Override %</th>
                <th className="text-right">2029 Effective %</th>
              </tr>
            </thead>
            <tbody>
              {mixOverrides.map((ov) => {
                const buMix = forecast.bu27MixByDimKey[ov.dimKey] ?? 0;
                const eff28 =
                  ov.override2028Pct !== null ? ov.override2028Pct : buMix;
                const eff29 =
                  ov.override2029Pct !== null ? ov.override2029Pct : buMix;
                return (
                  <tr key={ov.dimKey}>
                    <td className="font-medium text-[var(--brand)]">
                      {ov.resourceType} · {ov.country} · {ov.profile}
                    </td>
                    <td className="text-right tabular-nums text-[var(--muted)]">
                      {formatPct(buMix, 2)}
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        step={0.5}
                        min={0}
                        max={100}
                        placeholder="Auto"
                        aria-label={`2028 mix override percent for ${ov.dimKey}`}
                        className="editable-input w-24 text-right"
                        value={
                          ov.override2028Pct === null
                            ? ''
                            : Number((ov.override2028Pct * 100).toFixed(2))
                        }
                        onChange={(e) => {
                          if (e.target.value.trim() === '') {
                            onUpdateMixOverride(ov.dimKey, 2028, null);
                          } else {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v >= 0) {
                              onUpdateMixOverride(ov.dimKey, 2028, v / 100);
                            }
                          }
                        }}
                      />
                    </td>
                    <td className="text-right tabular-nums font-medium">
                      {formatPct(eff28, 2)}
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        step={0.5}
                        min={0}
                        max={100}
                        placeholder="Auto"
                        aria-label={`2029 mix override percent for ${ov.dimKey}`}
                        className="editable-input w-24 text-right"
                        value={
                          ov.override2029Pct === null
                            ? ''
                            : Number((ov.override2029Pct * 100).toFixed(2))
                        }
                        onChange={(e) => {
                          if (e.target.value.trim() === '') {
                            onUpdateMixOverride(ov.dimKey, 2029, null);
                          } else {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v >= 0) {
                              onUpdateMixOverride(ov.dimKey, 2029, v / 100);
                            }
                          }
                        }}
                      />
                    </td>
                    <td className="text-right tabular-nums font-medium">
                      {formatPct(eff29, 2)}
                    </td>
                  </tr>
                );
              })}
              <tr className="row-total">
                <td>Effective Mix Normalization Sum</td>
                <td className="text-right tabular-nums">100.00%</td>
                <td className="text-right text-[var(--muted)]">—</td>
                <td
                  className="text-right tabular-nums"
                  style={sum28Invalid ? {color: 'var(--danger)'} : undefined}
                >
                  {formatPct(sum28, 2)} {sum28Invalid ? '(Invalid)' : '(OK)'}
                </td>
                <td className="text-right text-[var(--muted)]">—</td>
                <td
                  className="text-right tabular-nums"
                  style={sum29Invalid ? {color: 'var(--danger)'} : undefined}
                >
                  {formatPct(sum29, 2)} {sum29Invalid ? '(Invalid)' : '(OK)'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Dimension Master & Rate Card */}
      <section className="mb-7">
        <div className="mb-3">
          <h2 className="section-title">
            3. Dimension Master &amp; Fallback Rate Card (tbl_Dim_Master)
          </h2>
          <p className="text-[12px] text-[var(--muted)]">
            Authoritative standard/effective fallback rates used by
            09_Variance_Engine when actuals appear in unbudgeted combinations.
          </p>
        </div>

        <div className="table-card overflow-x-auto mb-4">
          <table className="data-table">
            <thead>
              <tr>
                <th className="text-left">DimKey</th>
                <th className="text-left">Type</th>
                <th className="text-left">Country</th>
                <th className="text-left">Profile</th>
                <th className="text-right">Gov Std Rate (CHF)</th>
                <th className="text-right">P&amp;L Eff Rate (CHF)</th>
                <th className="text-right">Custom 28–29 P&amp;L Rate</th>
                <th className="text-right">Default CAPEX %</th>
              </tr>
            </thead>
            <tbody>
              {dimMaster.map((dm) => (
                <tr key={dm.id}>
                  <td className="font-mono text-[12px] text-[var(--muted)]">
                    {makeDimKey(dm.resourceType, dm.country, dm.profile)}
                  </td>
                  <td>{dm.resourceType}</td>
                  <td className="font-semibold text-[var(--brand)]">
                    {dm.country}
                  </td>
                  <td>{dm.profile}</td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={10}
                      aria-label={`Governance Standard Rate for ${dm.id}`}
                      className="editable-input w-24 text-right"
                      value={dm.govStdRate}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) {
                          onUpdateDimMaster(dm.id, {govStdRate: v});
                        }
                      }}
                    />
                  </td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={10}
                      aria-label={`P&L Effective Rate for ${dm.id}`}
                      className="editable-input w-24 text-right"
                      value={dm.pnlEffRate}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) {
                          onUpdateDimMaster(dm.id, {pnlEffRate: v});
                        }
                      }}
                    />
                  </td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={10}
                      aria-label={`Custom 2028-2029 P&L Rate for ${dm.id}`}
                      className="editable-input w-24 text-right"
                      value={dm.custom2829PnlRate}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) {
                          onUpdateDimMaster(dm.id, {custom2829PnlRate: v});
                        }
                      }}
                    />
                  </td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={1}
                      min={0}
                      max={100}
                      aria-label={`Default CAPEX percent for ${dm.id}`}
                      className="editable-input w-20 text-right"
                      value={Number((dm.defaultCapexPct * 100).toFixed(1))}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0 && v <= 100) {
                          onUpdateDimMaster(dm.id, {defaultCapexPct: v / 100});
                        }
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Dimension & Project Forms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleAddDim} className="surface-card p-5">
            <h3 className="text-[14px] font-semibold text-[var(--brand)] mb-3">
              Register New Dimension &amp; Fallback Rate
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
              <label className="block">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
                  Type
                </span>
                <select
                  className="editable-input w-full"
                  value={newResType}
                  onChange={(e) =>
                    setNewResType(e.target.value as ResourceType)
                  }
                >
                  <option value="Internal">Internal</option>
                  <option value="External">External</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
                  Country
                </span>
                <input
                  type="text"
                  maxLength={3}
                  placeholder="SG"
                  className="editable-input w-full uppercase"
                  value={newCountry}
                  onChange={(e) => setNewCountry(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
                  Profile
                </span>
                <input
                  type="text"
                  className="editable-input w-full"
                  value={newProfile}
                  onChange={(e) => setNewProfile(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
                  Gov Rate
                </span>
                <input
                  type="number"
                  className="editable-input w-full text-right"
                  value={newGovRate}
                  onChange={(e) => setNewGovRate(Number(e.target.value))}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
                  P&amp;L Rate
                </span>
                <input
                  type="number"
                  className="editable-input w-full text-right"
                  value={newPnlRate}
                  onChange={(e) => setNewPnlRate(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="mt-3 flex justify-end">
              <button type="submit" className="btn-primary">
                Add to Master Data
              </button>
            </div>
          </form>

          <form onSubmit={handleAddProject} className="surface-card p-5">
            <h3 className="text-[14px] font-semibold text-[var(--brand)] mb-2">
              Authorized Project Registry
            </h3>
            <p className="text-[12px] text-[var(--muted)] mb-3">
              Active projects ({validProjects.length}):{' '}
              {validProjects.join(' · ')}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Register new project name..."
                aria-label="New project name"
                className="editable-input flex-1"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Register Project
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
