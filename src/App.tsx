import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {computeAuditReport} from './engine/auditEngine';
import {computeCostEngine} from './engine/costEngine';
import {
  STORAGE_KEY,
  buildBackupFilename,
  validateBackupPayload,
} from './engine/csvAndBackup';
import {computeForecastEngine} from './engine/forecastEngine';
import {formatTimestampEnUs, makeDimKey} from './engine/formatters';
import {createInitialWorkbookState} from './engine/seedData';
import {
  ControlParams,
  DimMasterRow,
  FactRow,
  Plan2829Input,
  SheetId,
  WorkbookState,
} from './engine/types';
import {computeVarianceEngine} from './engine/varianceEngine';
import {
  BulkCsvImportModal,
  ImportBackupModal,
  ResetConfirmModal,
} from './components/shared/DataModals';
import {CostEngineView} from './components/views/CostEngineView';
import {DashboardView} from './components/views/DashboardView';
import {DataCheckView} from './components/views/DataCheckView';
import {ForecastEngineView} from './components/views/ForecastEngineView';
import {ForecastView} from './components/views/ForecastView';
import {InputDataView} from './components/views/InputDataView';
import {ParametersView} from './components/views/ParametersView';
import {PlanningView} from './components/views/PlanningView';
import {VarianceAnalysisView} from './components/views/VarianceAnalysisView';
import {VarianceEngineView} from './components/views/VarianceEngineView';

interface SheetTabDef {
  id: SheetId;
  shortLabel: string;
  fullTitle: string;
}

const SHEET_TABS: SheetTabDef[] = [
  {id: '01_Dashboard', shortLabel: '01 Dashboard', fullTitle: '01_Dashboard'},
  {id: '02_Planning', shortLabel: '02 Planning', fullTitle: '02_Planning'},
  {
    id: '03_Variance_Analysis',
    shortLabel: '03 Variance',
    fullTitle: '03_Variance_Analysis',
  },
  {id: '04_Forecast', shortLabel: '04 Forecast', fullTitle: '04_Forecast'},
  {
    id: '05_Input_Data',
    shortLabel: '05 Input Data',
    fullTitle: '05_Input_Data',
  },
  {
    id: '06_Parameters',
    shortLabel: '06 Parameters',
    fullTitle: '06_Parameters',
  },
  {
    id: '07_Cost_Engine',
    shortLabel: '07 Cost Engine',
    fullTitle: '07_Cost_Engine',
  },
  {
    id: '08_Forecast_Engine',
    shortLabel: '08 FC Engine',
    fullTitle: '08_Forecast_Engine',
  },
  {
    id: '09_Variance_Engine',
    shortLabel: '09 Var Engine',
    fullTitle: '09_Variance_Engine',
  },
  {
    id: '10_Data_Check',
    shortLabel: '10 Data Check',
    fullTitle: '10_Data_Check',
  },
];

function getInitialSheetFromHash(): SheetId {
  const hash = window.location.hash.replace(/^#/, '');
  const matched = SHEET_TABS.find((t) => t.id === hash);
  return matched ? matched.id : '01_Dashboard';
}

function loadInitialState(): WorkbookState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validated = validateBackupPayload(parsed);
      if (validated.valid) {
        return {
          ...validated.state,
          lastSavedIso:
            typeof parsed.lastSavedIso === 'string'
              ? parsed.lastSavedIso
              : validated.state.lastSavedIso,
        };
      }
    }
  } catch {
    // Fall back cleanly to deterministic seed data
  }
  const fresh = createInitialWorkbookState();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
  return fresh;
}

export default function App() {
  const [workbook, setWorkbook] = useState<WorkbookState>(loadInitialState);
  const [activeSheet, setActiveSheet] = useState<SheetId>(
    getInitialSheetFromHash,
  );
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync URL hash navigation (no BrowserRouter — safe for subpath deployment)
  const navigateTo = useCallback((sheet: SheetId) => {
    setActiveSheet(sheet);
    if (window.location.hash !== `#${sheet}`) {
      window.location.hash = sheet;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveSheet(getInitialSheetFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showNotice = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Persist every workbook state mutation immediately to localStorage
  const commitWorkbook = useCallback(
    (updater: (prev: WorkbookState) => WorkbookState) => {
      setWorkbook((prev) => {
        const next: WorkbookState = {
          ...updater(prev),
          lastSavedIso: new Date().toISOString(),
        };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    },
    [],
  );

  // Derived unique filter options
  const allProjects = useMemo(() => {
    const set = new Set<string>(workbook.validProjects);
    for (const r of workbook.factData) set.add(r.project);
    return Array.from(set).sort();
  }, [workbook.factData, workbook.validProjects]);

  const allCountries = useMemo(() => {
    const set = new Set<string>();
    for (const d of workbook.dimMaster) set.add(d.country);
    for (const r of workbook.factData) set.add(r.country);
    return Array.from(set).sort();
  }, [workbook.factData, workbook.dimMaster]);

  // Run DAG calculation engines: 07_Cost -> 08_Forecast -> 09_Variance -> 10_Data_Check
  const costSummary = useMemo(
    () => computeCostEngine(workbook.factData, workbook.control),
    [workbook.factData, workbook.control],
  );

  const forecastResult = useMemo(
    () =>
      computeForecastEngine(
        costSummary.rows,
        workbook.control,
        workbook.dimMaster,
        workbook.plan2829,
        workbook.mixOverrides,
      ),
    [
      costSummary.rows,
      workbook.control,
      workbook.dimMaster,
      workbook.plan2829,
      workbook.mixOverrides,
    ],
  );

  const varianceResult = useMemo(
    () =>
      computeVarianceEngine(
        costSummary.rows,
        forecastResult.fc27KeyPoints,
        workbook.control,
        workbook.dimMaster,
      ),
    [
      costSummary.rows,
      forecastResult.fc27KeyPoints,
      workbook.control,
      workbook.dimMaster,
    ],
  );

  const auditReport = useMemo(
    () =>
      computeAuditReport(
        workbook,
        costSummary,
        forecastResult,
        varianceResult,
      ),
    [workbook, costSummary, forecastResult, varianceResult],
  );

  // Compute full-portfolio 2027 FC27 Gov & P&L totals for 3-Year Dashboard chart
  const fc27ThreeYearBase = useMemo(() => {
    let govTotal = 0;
    let pnlCapex = 0;
    let pnlExpensed = 0;
    for (const pt of forecastResult.fc27KeyPoints) {
      if (pt.view === 'Governance') {
        govTotal += pt.cost;
      } else {
        pnlCapex += pt.capexCost;
        pnlExpensed += pt.expensedCost;
      }
    }
    return {govTotal, pnlCapex, pnlExpensed};
  }, [forecastResult.fc27KeyPoints]);

  // State mutation handlers
  const handleControlChange = useCallback(
    (patch: Partial<ControlParams>) => {
      commitWorkbook((prev) => ({
        ...prev,
        control: {...prev.control, ...patch},
      }));
    },
    [commitWorkbook],
  );

  const handleUpdatePlan2829 = useCallback(
    (patch: Partial<Plan2829Input>) => {
      commitWorkbook((prev) => ({
        ...prev,
        plan2829: {...prev.plan2829, ...patch},
      }));
    },
    [commitWorkbook],
  );

  const handleUpdateFactRow = useCallback(
    (id: string, patch: Partial<FactRow>) => {
      commitWorkbook((prev) => ({
        ...prev,
        factData: prev.factData.map((r) =>
          r.id === id ? {...r, ...patch} : r,
        ),
      }));
    },
    [commitWorkbook],
  );

  const handleAddFactRow = useCallback(
    (row: FactRow) => {
      commitWorkbook((prev) => ({
        ...prev,
        factData: [row, ...prev.factData],
      }));
      showNotice('Added new fact record to 05_Input_Data.');
    },
    [commitWorkbook, showNotice],
  );

  const handleDeleteFactRow = useCallback(
    (id: string) => {
      commitWorkbook((prev) => ({
        ...prev,
        factData: prev.factData.filter((r) => r.id !== id),
      }));
    },
    [commitWorkbook],
  );

  const handleUpdateDimMaster = useCallback(
    (id: string, patch: Partial<DimMasterRow>) => {
      commitWorkbook((prev) => ({
        ...prev,
        dimMaster: prev.dimMaster.map((d) =>
          d.id === id ? {...d, ...patch} : d,
        ),
      }));
    },
    [commitWorkbook],
  );

  const handleAddDimMaster = useCallback(
    (row: DimMasterRow) => {
      const dk = makeDimKey(row.resourceType, row.country, row.profile);
      commitWorkbook((prev) => {
        const exists = prev.mixOverrides.some((m) => m.dimKey === dk);
        return {
          ...prev,
          dimMaster: [...prev.dimMaster, row],
          mixOverrides: exists
            ? prev.mixOverrides
            : [
                ...prev.mixOverrides,
                {
                  dimKey: dk,
                  resourceType: row.resourceType,
                  country: row.country,
                  profile: row.profile,
                  override2028Pct: null,
                  override2029Pct: null,
                },
              ],
        };
      });
      showNotice(`Registered ${dk} in 06_Parameters Master Data.`);
    },
    [commitWorkbook, showNotice],
  );

  const handleAddProject = useCallback(
    (projectName: string) => {
      commitWorkbook((prev) => ({
        ...prev,
        validProjects: [...prev.validProjects, projectName],
      }));
      showNotice(`Registered project "${projectName}" in Master Data.`);
    },
    [commitWorkbook, showNotice],
  );

  const handleUpdateMixOverride = useCallback(
    (dimKey: string, year: 2028 | 2029, value: number | null) => {
      commitWorkbook((prev) => ({
        ...prev,
        mixOverrides: prev.mixOverrides.map((m) =>
          m.dimKey === dimKey
            ? year === 2028
              ? {...m, override2028Pct: value}
              : {...m, override2029Pct: value}
            : m,
        ),
      }));
    },
    [commitWorkbook],
  );

  const handleNormalizeMix = useCallback(
    (year: 2028 | 2029) => {
      commitWorkbook((prev) => {
        const effectiveList = prev.mixOverrides.map((m) => {
          const auto = forecastResult.bu27MixByDimKey[m.dimKey] ?? 0;
          const raw =
            year === 2028
              ? m.override2028Pct ?? auto
              : m.override2029Pct ?? auto;
          return {dimKey: m.dimKey, val: Math.max(0, raw)};
        });
        const total = effectiveList.reduce((acc, x) => acc + x.val, 0);
        if (total <= 0) return prev;
        const normMap = new Map(
          effectiveList.map((x) => [x.dimKey, x.val / total]),
        );
        return {
          ...prev,
          mixOverrides: prev.mixOverrides.map((m) => {
            const normVal = normMap.get(m.dimKey) ?? 0;
            return year === 2028
              ? {...m, override2028Pct: normVal}
              : {...m, override2029Pct: normVal};
          }),
        };
      });
      showNotice(`Normalized ${year} effective mix to 100.00%.`);
    },
    [commitWorkbook, forecastResult.bu27MixByDimKey, showNotice],
  );

  const handleClearMixOverrides = useCallback(
    (year: 2028 | 2029) => {
      commitWorkbook((prev) => ({
        ...prev,
        mixOverrides: prev.mixOverrides.map((m) =>
          year === 2028
            ? {...m, override2028Pct: null}
            : {...m, override2029Pct: null},
        ),
      }));
      showNotice(`Reset ${year} mix overrides to BU27 automatic proportions.`);
    },
    [commitWorkbook, showNotice],
  );

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(workbook, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildBackupFilename();
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Exported backup file ${buildBackupFilename()}.`);
  };

  const handleRestoreBackup = (restored: WorkbookState) => {
    commitWorkbook(() => restored);
    showNotice('Workbook backup restored successfully.');
  };

  const handleBulkCsvImport = (rows: FactRow[], mode: 'append' | 'replace') => {
    commitWorkbook((prev) => ({
      ...prev,
      factData: mode === 'replace' ? rows : [...rows, ...prev.factData],
    }));
    showNotice(
      `${mode === 'replace' ? 'Replaced' : 'Appended'} ${rows.length.toLocaleString('en-US')} rows in 05_Input_Data.`,
    );
  };

  const handleConfirmReset = () => {
    const fresh = createInitialWorkbookState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage error
    }
    setWorkbook(fresh);
    showNotice('Workbook reset to default FY2027 baseline.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--body-text)]">
      {/* Sticky Top Horizontal Navigation Bar (56px, white, 1px bottom border) */}
      <header className="app-navbar">
        <div className="max-w-[1400px] mx-auto h-full px-4 md:px-10 flex items-center justify-between gap-4">
          {/* Left: Brand Theseus Workshop + One-Line Product Description */}
          <div className="flex items-baseline gap-2.5 whitespace-nowrap shrink-0">
            <span className="font-heading text-[20px] font-semibold tracking-[-0.02em] text-[var(--brand)]">
              Theseus Workshop
            </span>
            <span
              className="hidden xl:inline text-[12px] text-[var(--muted)]"
              aria-hidden="true"
            >
              ·
            </span>
            <span className="hidden xl:inline text-[12px] text-[var(--muted)]">
              BU27 / AC27 / FC27 IT Cost FP&amp;A Model
            </span>
          </div>

          {/* Right: 10 Workbook Sheet Tabs */}
          <nav
            aria-label="Workbook Sheets"
            className="flex items-center gap-0.5 overflow-x-auto no-scrollbar"
          >
            {SHEET_TABS.map((tab) => {
              const isActive = activeSheet === tab.id;
              const isAuditTab = tab.id === '10_Data_Check';
              const hasFail = isAuditTab && auditReport.failCount > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.fullTitle}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigateTo(tab.id)}
                  className={`nav-tab ${isActive ? 'nav-tab-active' : ''}`}
                  style={hasFail && !isActive ? {color: 'var(--danger)'} : undefined}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area (max-width 1400px, centered, 40px side padding) */}
      <main className="flex-1 w-full">
        <div className="page-wrapper">
          {/* Persistent Workspace Data Management Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
              <span>
                Last saved:{' '}
                <strong className="font-medium text-[var(--brand)] tabular-nums">
                  {formatTimestampEnUs(workbook.lastSavedIso)}
                </strong>
              </span>
              {toastMessage && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    role="status"
                    className="text-[var(--accent)] font-medium"
                  >
                    {toastMessage}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleExportBackup}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export Backup
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setImportModalOpen(true)}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Import Backup
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setCsvModalOpen(true)}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                Bulk CSV Import
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setResetModalOpen(true)}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Data
              </button>
            </div>
          </div>

          {/* Active Workbook Sheet View */}
          {activeSheet === '01_Dashboard' && (
            <DashboardView
              control={workbook.control}
              projects={allProjects}
              countries={allCountries}
              onControlChange={handleControlChange}
              variance={varianceResult}
              forecast={forecastResult}
              audit={auditReport}
              fc27GovTotal={fc27ThreeYearBase.govTotal}
              fc27PnlExpensed={fc27ThreeYearBase.pnlExpensed}
              fc27PnlCapex={fc27ThreeYearBase.pnlCapex}
              onNavigate={navigateTo}
            />
          )}

          {activeSheet === '02_Planning' && (
            <PlanningView
              costRows={costSummary.rows}
              plan2829={workbook.plan2829}
              bu27WeightedCapexPct={costSummary.bu27WeightedCapexPct}
              forecast={forecastResult}
              onUpdatePlan2829={handleUpdatePlan2829}
            />
          )}

          {activeSheet === '03_Variance_Analysis' && (
            <VarianceAnalysisView
              control={workbook.control}
              projects={allProjects}
              countries={allCountries}
              onControlChange={handleControlChange}
              variance={varianceResult}
            />
          )}

          {activeSheet === '04_Forecast' && (
            <ForecastView
              control={workbook.control}
              projects={allProjects}
              countries={allCountries}
              onControlChange={handleControlChange}
              forecast={forecastResult}
            />
          )}

          {activeSheet === '05_Input_Data' && (
            <InputDataView
              factData={workbook.factData}
              projects={allProjects}
              onUpdateRow={handleUpdateFactRow}
              onAddRow={handleAddFactRow}
              onDeleteRow={handleDeleteFactRow}
              onOpenCsvModal={() => setCsvModalOpen(true)}
            />
          )}

          {activeSheet === '06_Parameters' && (
            <ParametersView
              control={workbook.control}
              dimMaster={workbook.dimMaster}
              validProjects={workbook.validProjects}
              mixOverrides={workbook.mixOverrides}
              forecast={forecastResult}
              onControlChange={handleControlChange}
              onUpdateDimMaster={handleUpdateDimMaster}
              onAddDimMaster={handleAddDimMaster}
              onAddProject={handleAddProject}
              onUpdateMixOverride={handleUpdateMixOverride}
              onNormalizeMix={handleNormalizeMix}
              onClearMixOverrides={handleClearMixOverrides}
            />
          )}

          {activeSheet === '07_Cost_Engine' && (
            <CostEngineView
              costSummary={costSummary}
              control={workbook.control}
            />
          )}

          {activeSheet === '08_Forecast_Engine' && (
            <ForecastEngineView
              forecast={forecastResult}
              control={workbook.control}
            />
          )}

          {activeSheet === '09_Variance_Engine' && (
            <VarianceEngineView
              variance={varianceResult}
              control={workbook.control}
            />
          )}

          {activeSheet === '10_Data_Check' && (
            <DataCheckView audit={auditReport} onNavigate={navigateTo} />
          )}
        </div>
      </main>

      {/* Required English Footer Disclaimer */}
      <footer className="w-full py-5 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
          <span>
            All data in this tool is stored in your browser&apos;s localStorage.
            The page itself does not retain any user data.
          </span>
          <span>Theseus Workshop · IT Cost Planning &amp; Forecast Model</span>
        </div>
      </footer>

      {/* Modals */}
      <BulkCsvImportModal
        open={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImport={handleBulkCsvImport}
      />
      <ImportBackupModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onRestore={handleRestoreBackup}
      />
      <ResetConfirmModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
