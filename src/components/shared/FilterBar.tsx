import React from 'react';
import {
  ControlParams,
  HorizonMode,
  MONTH_NAMES,
  ResourceType,
  ViewMode,
} from '../../engine/types';

interface FilterBarProps {
  control: ControlParams;
  projects: string[];
  countries: string[];
  onChange: (patch: Partial<ControlParams>) => void;
  showHorizon?: boolean;
  showMonth?: boolean;
  showView?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  control,
  projects,
  countries,
  onChange,
  showHorizon = true,
  showMonth = true,
  showView = true,
}) => {
  const horizons: HorizonMode[] = ['MTD', 'YTD', 'Full Year'];
  const views: ViewMode[] = ['Governance', 'P&L'];

  return (
    <section
      aria-label="Global Analysis Filters"
      className="surface-card px-5 py-3.5 mb-6 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        {showView && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              View
            </span>
            <div className="segmented-group" role="group" aria-label="Cost View">
              {views.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onChange({view: v})}
                  aria-pressed={control.view === v}
                  className={`segmented-btn ${control.view === v ? 'segmented-btn-active' : ''}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {showHorizon && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              Horizon
            </span>
            <div className="segmented-group" role="group" aria-label="Reporting Horizon">
              {horizons.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChange({horizon: h})}
                  aria-pressed={control.horizon === h}
                  className={`segmented-btn ${control.horizon === h ? 'segmented-btn-active' : ''}`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
        )}

        {showMonth && (
          <label className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              Report Month
            </span>
            <select
              aria-label="Report Month"
              className="filter-select"
              value={control.reportMonth}
              onChange={(e) => onChange({reportMonth: Number(e.target.value)})}
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m} 2027
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Project
          </span>
          <select
            aria-label="Filter by Project"
            className="filter-select"
            value={control.filterProject}
            onChange={(e) => onChange({filterProject: e.target.value})}
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Country
          </span>
          <select
            aria-label="Filter by Country"
            className="filter-select"
            value={control.filterCountry}
            onChange={(e) => onChange({filterCountry: e.target.value})}
          >
            <option value="ALL">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            Resource
          </span>
          <select
            aria-label="Filter by Resource Type"
            className="filter-select"
            value={control.filterResourceType}
            onChange={(e) =>
              onChange({
                filterResourceType: e.target.value as 'ALL' | ResourceType,
              })
            }
          >
            <option value="ALL">All Types</option>
            <option value="Internal">Internal</option>
            <option value="External">External</option>
          </select>
        </label>

        {(control.filterProject !== 'ALL' ||
          control.filterCountry !== 'ALL' ||
          control.filterResourceType !== 'ALL') && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              onChange({
                filterProject: 'ALL',
                filterCountry: 'ALL',
                filterResourceType: 'ALL',
              })
            }
          >
            Clear Filters
          </button>
        )}
      </div>
    </section>
  );
};

export const InlineDataBar: React.FC<{
  value: number;
  max: number;
  widthClass?: string;
}> = ({value, max, widthClass = 'w-20'}) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (Math.abs(value) / max) * 100)) : 0;
  return (
    <div className={`data-bar-track ${widthClass}`} aria-hidden="true">
      <div className="data-bar-fill" style={{width: `${pct}%`}} />
    </div>
  );
};
