import React, {useMemo, useState} from 'react';
import {
  formatCHF,
  formatPct,
  getMonthName,
} from '../../engine/formatters';
import {
  FactRow,
  MONTH_NAMES,
  ResourceType,
  Scenario,
  ViewMode,
} from '../../engine/types';

interface InputDataViewProps {
  factData: FactRow[];
  projects: string[];
  onUpdateRow: (id: string, patch: Partial<FactRow>) => void;
  onAddRow: (row: FactRow) => void;
  onDeleteRow: (id: string) => void;
  onOpenCsvModal: () => void;
}

export const InputDataView: React.FC<InputDataViewProps> = ({
  factData,
  projects,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onOpenCsvModal,
}) => {
  const [search, setSearch] = useState('');
  const [scenarioFilter, setScenarioFilter] = useState<'ALL' | Scenario>('ALL');
  const [viewFilter, setViewFilter] = useState<'ALL' | ViewMode>('ALL');
  const [monthFilter, setMonthFilter] = useState<number | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return factData.filter((r) => {
      if (scenarioFilter !== 'ALL' && r.scenario !== scenarioFilter) return false;
      if (viewFilter !== 'ALL' && r.view !== viewFilter) return false;
      if (monthFilter !== 'ALL' && r.monthNum !== monthFilter) return false;
      if (q) {
        const hay =
          `${r.project} ${r.country} ${r.profile} ${r.resourceType} ${r.monthName} ${r.scenario} ${r.view}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [factData, search, scenarioFilter, viewFilter, monthFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const handleAddSampleRow = () => {
    const monthNum = monthFilter === 'ALL' ? 10 : monthFilter;
    const scenario: Scenario = scenarioFilter === 'ALL' ? 'AC' : scenarioFilter;
    const view: ViewMode = viewFilter === 'ALL' ? 'P&L' : viewFilter;
    const pdDays = 20;
    const unitRate = 1200;
    onAddRow({
      id: `manual-${Date.now()}`,
      fiscalYear: 2027,
      monthNum,
      monthName: getMonthName(monthNum),
      scenario,
      view,
      project: projects[0] ?? 'Core Banking Modernization',
      resourceType: 'Internal',
      country: 'CH',
      profile: 'Senior',
      pdDays,
      unitRate,
      pdCost: pdDays * unitRate,
      capexPct: view === 'P&L' ? 0.65 : 0,
    });
    setPage(1);
  };

  return (
    <div className="view-animate">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Standardized Fact Table (tbl_Fact_Data)</h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            05_Input_Data · {factData.length.toLocaleString('en-US')} total
            unpivoted records. Edit yellow cells directly or import CSV batches
            — every engine updates live.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={onOpenCsvModal}
          >
            Bulk CSV Import
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleAddSampleRow}
          >
            Add Fact Row
          </button>
        </div>
      </div>

      {/* Table Filter Bar */}
      <div className="surface-card px-5 py-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            aria-label="Search fact data rows"
            placeholder="Search project, country, profile..."
            className="filter-select w-60"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            aria-label="Filter by Scenario"
            className="filter-select"
            value={scenarioFilter}
            onChange={(e) => {
              setScenarioFilter(e.target.value as 'ALL' | Scenario);
              setPage(1);
            }}
          >
            <option value="ALL">All Scenarios (BU &amp; AC)</option>
            <option value="BU">BU Only</option>
            <option value="AC">AC Only</option>
          </select>

          <select
            aria-label="Filter by View"
            className="filter-select"
            value={viewFilter}
            onChange={(e) => {
              setViewFilter(e.target.value as 'ALL' | ViewMode);
              setPage(1);
            }}
          >
            <option value="ALL">All Views (Gov &amp; P&amp;L)</option>
            <option value="Governance">Governance</option>
            <option value="P&L">P&amp;L</option>
          </select>

          <select
            aria-label="Filter by Month"
            className="filter-select"
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(
                e.target.value === 'ALL' ? 'ALL' : Number(e.target.value),
              );
              setPage(1);
            }}
          >
            <option value="ALL">All Months</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="text-[12px] text-[var(--muted)] tabular-nums">
          Showing {filtered.length.toLocaleString('en-US')} matching rows
        </div>
      </div>

      {/* Editable Fact Table */}
      <div className="table-card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="text-left">FY</th>
              <th className="text-left">Month</th>
              <th className="text-left">Scen</th>
              <th className="text-left">View</th>
              <th className="text-left">Project</th>
              <th className="text-left">Type</th>
              <th className="text-left">Cty</th>
              <th className="text-left">Profile</th>
              <th className="text-right">PD Days</th>
              <th className="text-right">Unit Rate</th>
              <th className="text-right">Source PD Cost</th>
              <th className="text-right">CAPEX %</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => {
              const computed = row.pdDays * row.unitRate;
              const isCostMismatch = Math.abs(row.pdCost - computed) >= 0.01;
              const isInvalid =
                row.pdDays < 0 ||
                row.unitRate <= 0 ||
                row.capexPct < 0 ||
                row.capexPct > 1;
              return (
                <tr
                  key={row.id}
                  className={isCostMismatch || isInvalid ? 'row-anomaly' : ''}
                >
                  <td className="tabular-nums">{row.fiscalYear}</td>
                  <td>{row.monthName}</td>
                  <td>
                    <span className="status-pill status-pill-neutral">
                      {row.scenario}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">{row.view}</td>
                  <td className="whitespace-nowrap font-medium text-[var(--brand)]">
                    {row.project}
                  </td>
                  <td>
                    <select
                      aria-label={`Resource Type for ${row.id}`}
                      className="editable-input py-1 px-1.5 text-[12px]"
                      value={row.resourceType}
                      onChange={(e) =>
                        onUpdateRow(row.id, {
                          resourceType: e.target.value as ResourceType,
                        })
                      }
                    >
                      <option value="Internal">Internal</option>
                      <option value="External">External</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="text"
                      aria-label={`Country for ${row.id}`}
                      className="editable-input w-12 text-center uppercase text-[12px]"
                      value={row.country}
                      onChange={(e) =>
                        onUpdateRow(row.id, {
                          country: e.target.value.toUpperCase(),
                        })
                      }
                    />
                  </td>
                  <td className="whitespace-nowrap">{row.profile}</td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={0.5}
                      aria-label={`PD Days for ${row.id}`}
                      className="editable-input w-20 text-right"
                      value={row.pdDays}
                      onChange={(e) => {
                        const pd = Number(e.target.value);
                        if (Number.isFinite(pd)) {
                          onUpdateRow(row.id, {
                            pdDays: pd,
                            pdCost: Math.round(pd * row.unitRate * 100) / 100,
                          });
                        }
                      }}
                    />
                  </td>
                  <td className="text-right">
                    <input
                      type="number"
                      step={10}
                      aria-label={`Unit Rate for ${row.id}`}
                      className="editable-input w-22 text-right"
                      value={row.unitRate}
                      onChange={(e) => {
                        const rate = Number(e.target.value);
                        if (Number.isFinite(rate)) {
                          onUpdateRow(row.id, {
                            unitRate: rate,
                            pdCost: Math.round(row.pdDays * rate * 100) / 100,
                          });
                        }
                      }}
                    />
                  </td>
                  <td
                    className="text-right tabular-nums font-medium"
                    style={
                      isCostMismatch ? {color: 'var(--danger)'} : undefined
                    }
                    title={`Computed PD × Rate = ${formatCHF(computed, 2)}`}
                  >
                    {formatCHF(row.pdCost, 2)}
                  </td>
                  <td className="text-right">
                    {row.view === 'P&L' ? (
                      <input
                        type="number"
                        step={1}
                        aria-label={`CAPEX percent for ${row.id}`}
                        className="editable-input w-18 text-right"
                        value={Number((row.capexPct * 100).toFixed(1))}
                        onChange={(e) => {
                          const pct = Number(e.target.value);
                          if (Number.isFinite(pct)) {
                            onUpdateRow(row.id, {capexPct: pct / 100});
                          }
                        }}
                      />
                    ) : (
                      <span className="text-[var(--muted)] tabular-nums">
                        {formatPct(0, 0)}
                      </span>
                    )}
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn-secondary py-1 px-2 text-[11px]"
                      aria-label={`Delete fact row ${row.id}`}
                      onClick={() => onDeleteRow(row.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
            {pageRows.length === 0 && (
              <tr>
                <td
                  colSpan={13}
                  className="text-center py-8 text-[var(--muted)]"
                >
                  No fact records match your search criteria. Clear filters or
                  import CSV data.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination Footer */}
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
