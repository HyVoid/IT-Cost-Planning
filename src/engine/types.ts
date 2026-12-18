export type Scenario = 'BU' | 'AC';
export type ViewMode = 'Governance' | 'P&L';
export type HorizonMode = 'MTD' | 'YTD' | 'Full Year';
export type ResourceType = 'Internal' | 'External';
export type FcRateMethod = 'Weighted_Avg' | 'Simple_Avg';
export type RateBasis2829 = 'BU27_Rate' | 'FC27_L3M_Rate' | 'Custom_Param';

export type SheetId =
  | '01_Dashboard'
  | '02_Planning'
  | '03_Variance_Analysis'
  | '04_Forecast'
  | '05_Input_Data'
  | '06_Parameters'
  | '07_Cost_Engine'
  | '08_Forecast_Engine'
  | '09_Variance_Engine'
  | '10_Data_Check';

export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export interface FactRow {
  id: string;
  fiscalYear: number;
  monthNum: number; // 1..12
  monthName: string;
  scenario: Scenario;
  view: ViewMode;
  project: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  pdDays: number;
  unitRate: number; // CHF / PD
  pdCost: number; // Source table reported cost (for CHK-01 cross-check)
  capexPct: number; // 0..1 (applicable in P&L view)
}

export interface ControlParams {
  reportMonth: number; // 1..12
  view: ViewMode;
  horizon: HorizonMode;
  fcRateMethod: FcRateMethod;
  rateBasis2829: RateBasis2829;
  manualCutoffMonth: number | null; // null = Auto_Last_AC_Month
  yearMapping2026To2027: boolean;
  filterProject: string; // 'ALL' or project name
  filterCountry: string; // 'ALL' or country code
  filterResourceType: 'ALL' | ResourceType;
}

export interface DimMasterRow {
  id: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  govStdRate: number;
  pnlEffRate: number;
  custom2829PnlRate: number;
  defaultCapexPct: number; // 0..1
}

export interface Plan2829Input {
  govTotalCost2028: number;
  govTotalCost2029: number;
  govRateInflationPct: number; // annual e.g. 0.02 = 2%
  pnlRateInflationPct: number; // annual e.g. 0.025 = 2.5%
  capexPct2028Override: number | null; // null = inherit BU27 weighted avg
  capexPct2029Override: number | null;
}

export interface MixOverrideRow {
  dimKey: string; // ResourceType|Country|Profile
  resourceType: ResourceType;
  country: string;
  profile: string;
  override2028Pct: number | null; // 0..1 or null = inherit BU27 mix
  override2029Pct: number | null;
}

export interface WorkbookState {
  schemaVersion: number;
  lastSavedIso: string;
  factData: FactRow[];
  control: ControlParams;
  dimMaster: DimMasterRow[];
  validProjects: string[];
  plan2829: Plan2829Input;
  mixOverrides: MixOverrideRow[];
}

export interface CostEngineRow extends FactRow {
  effectiveFiscalYear: number;
  dimKey: string;
  fullKey: string;
  computedCost: number;
  capexCost: number;
  expensedCost: number;
  sourceDelta: number;
  inPeriodFlag: 0 | 1;
}

export interface CostEngineSummary {
  rows: CostEngineRow[];
  totalSourceCost: number;
  totalComputedCost: number;
  sourceReconciliationDelta: number;
  bu27FullYearGovCost: number;
  bu27FullYearPnlCost: number;
  bu27WeightedCapexPct: number;
}

export interface L3mKeyDiagnostic {
  view: ViewMode;
  project: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  dimKey: string;
  fullKey: string;
  l3mStartMonth: number;
  l3mEndMonth: number;
  spanMonths: number;
  l3mTotalPd: number;
  l3mTotalCost: number;
  l3mAvgPd: number;
  l3mWeightedRate: number;
  l3mSimpleRate: number;
  selectedFcRate: number;
  bu27FallbackRate: number;
  l3mWeightedCapexPct: number;
  usedBuFallback: boolean;
}

export interface Fc27MonthlyRow {
  monthNum: number;
  monthName: string;
  status: 'Actual' | 'Forecast';
  buPd: number;
  buCost: number;
  buCapex: number;
  buExpensed: number;
  fcPd: number;
  fcCost: number;
  fcCapex: number;
  fcExpensed: number;
  varianceCost: number;
}

export interface Fc27KeyMonthlyPoint {
  view: ViewMode;
  project: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  dimKey: string;
  fullKey: string;
  monthNum: number;
  status: 'Actual' | 'Forecast';
  pdDays: number;
  unitRate: number;
  cost: number;
  capexCost: number;
  expensedCost: number;
}

export interface Allocation2829Row {
  year: 2028 | 2029;
  dimKey: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  bu27MixPct: number;
  manualOverridePct: number | null;
  effectiveMixPct: number;
  govRateBase: number;
  govRateInflated: number;
  govCost: number;
  impliedPd: number;
  pnlRateBase: number;
  pnlRateInflated: number;
  pnlCost: number;
  capexPct: number;
  capexCost: number;
  expensedCost: number;
}

export interface YearAllocationSummary {
  year: 2028 | 2029;
  rows: Allocation2829Row[];
  effectiveMixSum: number;
  totalGovCost: number;
  totalImpliedPd: number;
  totalPnlCost: number;
  totalCapex: number;
  totalExpensed: number;
  weightedCapexPct: number;
}

export interface ForecastEngineResult {
  autoLastAcMonth: number;
  effectiveCutoffMonth: number;
  l3mStartMonth: number;
  l3mSpanMonths: number;
  l3mDiagnostics: L3mKeyDiagnostic[];
  fc27KeyPoints: Fc27KeyMonthlyPoint[];
  fc27Monthly: Fc27MonthlyRow[];
  fc27Totals: {
    ytdActualCost: number;
    remainingForecastCost: number;
    fyForecastCost: number;
    fyBudgetCost: number;
    fyForecastPd: number;
    fyBudgetPd: number;
    fyForecastCapex: number;
    fyForecastExpensed: number;
    fyBudgetCapex: number;
    continuityDelta: number;
  };
  alloc2028: YearAllocationSummary;
  alloc2029: YearAllocationSummary;
  bu27MixByDimKey: Record<string, number>;
}

export interface VarianceBridgeRow {
  dimKey: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  buPd: number;
  buCost: number;
  compPd: number;
  compCost: number;
  rateBuIe: number;
  rateBuCty: number;
  rateBuCell: number;
  fallbackTier: 'BU_Actual' | 'RateCard' | 'Parent_Cty' | 'Parent_IE' | 'Overall_BU';
  s0: number;
  s1: number;
  s2: number;
  s3: number;
  s4: number;
  s5: number;
}

export interface WaterfallStep {
  id: string;
  label: string;
  kind: 'total' | 'delta';
  value: number;
  base: number;
  height: number;
  cumulative: number;
}

export interface VarianceDrilldownItem {
  key: string;
  buPd: number;
  compPd: number;
  buCost: number;
  compCost: number;
  totalVariance: number;
  variancePct: number;
  deltaVolume: number;
  deltaIE: number;
  deltaCountry: number;
  deltaProfile: number;
  deltaRate: number;
  residual: number;
}

export interface VarianceEngineResult {
  comparisonLabel: 'AC27' | 'FC27';
  rows: VarianceBridgeRow[];
  s0: number;
  s1: number;
  s2: number;
  s3: number;
  s4: number;
  s5: number;
  totalBuPd: number;
  totalCompPd: number;
  totalBuCapex: number;
  totalCompCapex: number;
  deltaVolume: number;
  deltaIE: number;
  deltaCountry: number;
  deltaProfile: number;
  deltaRate: number;
  totalVariance: number;
  totalVariancePct: number;
  residual: number;
  unbudgetedDimKeys: string[];
  waterfall: WaterfallStep[];
  byProject: VarianceDrilldownItem[];
  byCountry: VarianceDrilldownItem[];
}

export type AuditStatus = 'PASS' | 'WARN' | 'FAIL';

export interface AuditCheckItem {
  code: 'CHK-01' | 'CHK-02' | 'CHK-03' | 'CHK-04' | 'CHK-05' | 'CHK-06';
  title: string;
  ruleDescription: string;
  toleranceLabel: string;
  measuredValue: string;
  severity: 'Blocking' | 'Warning';
  status: AuditStatus;
  details: string[];
  fixSheet: SheetId;
}

export interface AuditReport {
  checks: AuditCheckItem[];
  passCount: number;
  warnCount: number;
  failCount: number;
  overallStatus: AuditStatus;
  bannerText: string;
}
