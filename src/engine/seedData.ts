import {getMonthName, makeDimKey} from './formatters';
import {
  DimMasterRow,
  FactRow,
  MixOverrideRow,
  ResourceType,
  WorkbookState,
} from './types';

export const DEFAULT_PROJECTS = [
  'Core Banking Modernization',
  'Cloud Infrastructure Migration',
  'Cybersecurity Zero Trust',
  'Data Mesh Analytics',
];

export const DEFAULT_DIM_MASTER: DimMasterRow[] = [
  {
    id: 'dm-1',
    resourceType: 'Internal',
    country: 'CH',
    profile: 'Senior',
    govStdRate: 1350,
    pnlEffRate: 1260,
    custom2829PnlRate: 1295,
    defaultCapexPct: 0.65,
  },
  {
    id: 'dm-2',
    resourceType: 'Internal',
    country: 'CH',
    profile: 'Regular',
    govStdRate: 1080,
    pnlEffRate: 1015,
    custom2829PnlRate: 1040,
    defaultCapexPct: 0.60,
  },
  {
    id: 'dm-3',
    resourceType: 'Internal',
    country: 'DE',
    profile: 'Senior',
    govStdRate: 1050,
    pnlEffRate: 985,
    custom2829PnlRate: 1010,
    defaultCapexPct: 0.62,
  },
  {
    id: 'dm-4',
    resourceType: 'Internal',
    country: 'PL',
    profile: 'Regular',
    govStdRate: 640,
    pnlEffRate: 595,
    custom2829PnlRate: 620,
    defaultCapexPct: 0.58,
  },
  {
    id: 'dm-5',
    resourceType: 'Internal',
    country: 'IN',
    profile: 'Junior',
    govStdRate: 390,
    pnlEffRate: 365,
    custom2829PnlRate: 385,
    defaultCapexPct: 0.50,
  },
  {
    id: 'dm-6',
    resourceType: 'External',
    country: 'CH',
    profile: 'Senior',
    govStdRate: 1680,
    pnlEffRate: 1620,
    custom2829PnlRate: 1665,
    defaultCapexPct: 0.72,
  },
  {
    id: 'dm-7',
    resourceType: 'External',
    country: 'DE',
    profile: 'Regular',
    govStdRate: 1180,
    pnlEffRate: 1140,
    custom2829PnlRate: 1170,
    defaultCapexPct: 0.65,
  },
  {
    id: 'dm-8',
    resourceType: 'External',
    country: 'PL',
    profile: 'Regular',
    govStdRate: 780,
    pnlEffRate: 750,
    custom2829PnlRate: 775,
    defaultCapexPct: 0.60,
  },
  {
    id: 'dm-9',
    resourceType: 'External',
    country: 'IN',
    profile: 'Regular',
    govStdRate: 480,
    pnlEffRate: 460,
    custom2829PnlRate: 480,
    defaultCapexPct: 0.55,
  },
  {
    id: 'dm-10',
    resourceType: 'External',
    country: 'IN',
    profile: 'Junior',
    govStdRate: 340,
    pnlEffRate: 325,
    custom2829PnlRate: 340,
    defaultCapexPct: 0.45,
  },
];

interface StreamTemplate {
  project: string;
  resourceType: ResourceType;
  country: string;
  profile: string;
  baseBuPd: number;
  acPdFactor: number; // Realistic variance in volume & mix
  acRateFactor: number; // Realistic rate drift
  pnlPdRatio: number; // Slight Gov vs P&L PD difference (e.g. billable vs statutory)
  capexPct: number;
  seasonalityAmp: number;
}

const STREAM_TEMPLATES: StreamTemplate[] = [
  // Core Banking Modernization
  {
    project: 'Core Banking Modernization',
    resourceType: 'Internal',
    country: 'CH',
    profile: 'Senior',
    baseBuPd: 46,
    acPdFactor: 1.04,
    acRateFactor: 1.015,
    pnlPdRatio: 0.98,
    capexPct: 0.70,
    seasonalityAmp: 0.08,
  },
  {
    project: 'Core Banking Modernization',
    resourceType: 'Internal',
    country: 'PL',
    profile: 'Regular',
    baseBuPd: 64,
    acPdFactor: 0.94,
    acRateFactor: 1.01,
    pnlPdRatio: 0.99,
    capexPct: 0.68,
    seasonalityAmp: 0.06,
  },
  {
    project: 'Core Banking Modernization',
    resourceType: 'External',
    country: 'CH',
    profile: 'Senior',
    baseBuPd: 32,
    acPdFactor: 1.18,
    acRateFactor: 1.035,
    pnlPdRatio: 1.0,
    capexPct: 0.75,
    seasonalityAmp: 0.1,
  },
  {
    project: 'Core Banking Modernization',
    resourceType: 'External',
    country: 'IN',
    profile: 'Regular',
    baseBuPd: 52,
    acPdFactor: 0.92,
    acRateFactor: 0.98,
    pnlPdRatio: 1.0,
    capexPct: 0.65,
    seasonalityAmp: 0.05,
  },
  // Cloud Infrastructure Migration
  {
    project: 'Cloud Infrastructure Migration',
    resourceType: 'Internal',
    country: 'CH',
    profile: 'Regular',
    baseBuPd: 42,
    acPdFactor: 0.98,
    acRateFactor: 1.01,
    pnlPdRatio: 0.98,
    capexPct: 0.62,
    seasonalityAmp: 0.07,
  },
  {
    project: 'Cloud Infrastructure Migration',
    resourceType: 'Internal',
    country: 'DE',
    profile: 'Senior',
    baseBuPd: 38,
    acPdFactor: 1.06,
    acRateFactor: 1.02,
    pnlPdRatio: 0.99,
    capexPct: 0.64,
    seasonalityAmp: 0.06,
  },
  {
    project: 'Cloud Infrastructure Migration',
    resourceType: 'External',
    country: 'DE',
    profile: 'Regular',
    baseBuPd: 44,
    acPdFactor: 1.12,
    acRateFactor: 1.03,
    pnlPdRatio: 1.0,
    capexPct: 0.66,
    seasonalityAmp: 0.09,
  },
  {
    project: 'Cloud Infrastructure Migration',
    resourceType: 'External',
    country: 'PL',
    profile: 'Regular',
    baseBuPd: 56,
    acPdFactor: 1.08,
    acRateFactor: 1.015,
    pnlPdRatio: 1.0,
    capexPct: 0.60,
    seasonalityAmp: 0.05,
  },
  // Cybersecurity Zero Trust
  {
    project: 'Cybersecurity Zero Trust',
    resourceType: 'Internal',
    country: 'CH',
    profile: 'Senior',
    baseBuPd: 28,
    acPdFactor: 1.03,
    acRateFactor: 1.01,
    pnlPdRatio: 0.98,
    capexPct: 0.42,
    seasonalityAmp: 0.05,
  },
  {
    project: 'Cybersecurity Zero Trust',
    resourceType: 'Internal',
    country: 'IN',
    profile: 'Junior',
    baseBuPd: 48,
    acPdFactor: 1.15,
    acRateFactor: 0.99,
    pnlPdRatio: 0.99,
    capexPct: 0.35,
    seasonalityAmp: 0.04,
  },
  {
    project: 'Cybersecurity Zero Trust',
    resourceType: 'External',
    country: 'CH',
    profile: 'Senior',
    baseBuPd: 22,
    acPdFactor: 0.88,
    acRateFactor: 1.04,
    pnlPdRatio: 1.0,
    capexPct: 0.48,
    seasonalityAmp: 0.08,
  },
  // Data Mesh Analytics
  {
    project: 'Data Mesh Analytics',
    resourceType: 'Internal',
    country: 'DE',
    profile: 'Senior',
    baseBuPd: 30,
    acPdFactor: 0.96,
    acRateFactor: 1.005,
    pnlPdRatio: 0.98,
    capexPct: 0.58,
    seasonalityAmp: 0.06,
  },
  {
    project: 'Data Mesh Analytics',
    resourceType: 'Internal',
    country: 'PL',
    profile: 'Regular',
    baseBuPd: 50,
    acPdFactor: 1.05,
    acRateFactor: 1.02,
    pnlPdRatio: 0.99,
    capexPct: 0.56,
    seasonalityAmp: 0.05,
  },
  {
    project: 'Data Mesh Analytics',
    resourceType: 'External',
    country: 'IN',
    profile: 'Junior',
    baseBuPd: 60,
    acPdFactor: 1.10,
    acRateFactor: 0.975,
    pnlPdRatio: 1.0,
    capexPct: 0.52,
    seasonalityAmp: 0.07,
  },
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function buildSeedFactData(): FactRow[] {
  const rateLookup = new Map<string, DimMasterRow>();
  for (const dm of DEFAULT_DIM_MASTER) {
    rateLookup.set(makeDimKey(dm.resourceType, dm.country, dm.profile), dm);
  }

  const rows: FactRow[] = [];
  let seq = 1;

  for (let m = 1; m <= 12; m++) {
    const monthName = getMonthName(m);
    const monthWave = Math.sin(((m - 2) / 12) * Math.PI * 2);

    for (let tIdx = 0; tIdx < STREAM_TEMPLATES.length; tIdx++) {
      const tpl = STREAM_TEMPLATES[tIdx];
      const dm = rateLookup.get(makeDimKey(tpl.resourceType, tpl.country, tpl.profile));
      if (!dm) continue;

      const seasonalFactor = 1 + monthWave * tpl.seasonalityAmp;
      const buGovPd = round1(tpl.baseBuPd * seasonalFactor);
      const buGovRate = Math.round(dm.govStdRate);
      const buGovCost = round2(buGovPd * buGovRate);

      // BU Governance row
      rows.push({
        id: `fact-${seq++}`,
        fiscalYear: 2027,
        monthNum: m,
        monthName,
        scenario: 'BU',
        view: 'Governance',
        project: tpl.project,
        resourceType: tpl.resourceType,
        country: tpl.country,
        profile: tpl.profile,
        pdDays: buGovPd,
        unitRate: buGovRate,
        pdCost: buGovCost,
        capexPct: 0,
      });

      // BU P&L row
      const buPnlPd = round1(buGovPd * tpl.pnlPdRatio);
      const buPnlRate = Math.round(dm.pnlEffRate);
      const buPnlCost = round2(buPnlPd * buPnlRate);
      rows.push({
        id: `fact-${seq++}`,
        fiscalYear: 2027,
        monthNum: m,
        monthName,
        scenario: 'BU',
        view: 'P&L',
        project: tpl.project,
        resourceType: tpl.resourceType,
        country: tpl.country,
        profile: tpl.profile,
        pdDays: buPnlPd,
        unitRate: buPnlRate,
        pdCost: buPnlCost,
        capexPct: tpl.capexPct,
      });

      // AC rows exist for Jan..Sep (months 1..9), leaving Oct..Dec for FC27 L3M rolling forecast
      if (m <= 9) {
        const ramp = 1 + (m - 5) * 0.008;
        const microOsc = 1 + (((m * 7 + tIdx * 3) % 5) - 2) * 0.012;

        const acGovPd = round1(buGovPd * tpl.acPdFactor * ramp * microOsc);
        const acGovRate = Math.round(
          buGovRate * (tpl.acRateFactor + (m >= 7 ? 0.008 : 0)),
        );
        const acGovCost = round2(acGovPd * acGovRate);

        rows.push({
          id: `fact-${seq++}`,
          fiscalYear: 2027,
          monthNum: m,
          monthName,
          scenario: 'AC',
          view: 'Governance',
          project: tpl.project,
          resourceType: tpl.resourceType,
          country: tpl.country,
          profile: tpl.profile,
          pdDays: acGovPd,
          unitRate: acGovRate,
          pdCost: acGovCost,
          capexPct: 0,
        });

        const acPnlPd = round1(acGovPd * tpl.pnlPdRatio);
        const acPnlRate = Math.round(
          buPnlRate * (tpl.acRateFactor + (m >= 7 ? 0.006 : 0)),
        );
        const acPnlCost = round2(acPnlPd * acPnlRate);
        const acCapexPct = round2(
          Math.min(0.95, Math.max(0.1, tpl.capexPct + (m >= 6 ? 0.015 : -0.01))),
        );

        rows.push({
          id: `fact-${seq++}`,
          fiscalYear: 2027,
          monthNum: m,
          monthName,
          scenario: 'AC',
          view: 'P&L',
          project: tpl.project,
          resourceType: tpl.resourceType,
          country: tpl.country,
          profile: tpl.profile,
          pdDays: acPnlPd,
          unitRate: acPnlRate,
          pdCost: acPnlCost,
          capexPct: acCapexPct,
        });
      }
    }
  }

  return rows;
}

export function buildDefaultMixOverrides(): MixOverrideRow[] {
  return DEFAULT_DIM_MASTER.map((dm) => ({
    dimKey: makeDimKey(dm.resourceType, dm.country, dm.profile),
    resourceType: dm.resourceType,
    country: dm.country,
    profile: dm.profile,
    override2028Pct: null,
    override2029Pct: null,
  }));
}

export function createInitialWorkbookState(): WorkbookState {
  return {
    schemaVersion: 1,
    lastSavedIso: new Date().toISOString(),
    factData: buildSeedFactData(),
    control: {
      reportMonth: 9, // September (matches Jan-Sep AC27 actuals)
      view: 'P&L',
      horizon: 'YTD',
      fcRateMethod: 'Weighted_Avg',
      rateBasis2829: 'BU27_Rate',
      manualCutoffMonth: null,
      yearMapping2026To2027: true,
      filterProject: 'ALL',
      filterCountry: 'ALL',
      filterResourceType: 'ALL',
    },
    dimMaster: DEFAULT_DIM_MASTER.map((d) => ({...d})),
    validProjects: [...DEFAULT_PROJECTS],
    plan2829: {
      govTotalCost2028: 7_250_000,
      govTotalCost2029: 7_680_000,
      govRateInflationPct: 0.02,
      pnlRateInflationPct: 0.025,
      capexPct2028Override: null,
      capexPct2029Override: null,
    },
    mixOverrides: buildDefaultMixOverrides(),
  };
}
