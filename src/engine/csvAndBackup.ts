import {getMonthName} from './formatters';
import {FactRow, ResourceType, Scenario, ViewMode, WorkbookState} from './types';

export const STORAGE_KEY = 'theseus_workshop_it_cost_fpna_v1';

export function buildBackupFilename(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `IT-Cost-Planning-Forecast-Model-backup-${yyyy}-${mm}-${dd}.json`;
}

export function validateBackupPayload(
  raw: unknown,
): {valid: true; state: WorkbookState} | {valid: false; error: string} {
  if (!raw || typeof raw !== 'object') {
    return {valid: false, error: 'Backup file must contain a valid JSON object.'};
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.factData)) {
    return {valid: false, error: 'Backup is missing a valid "factData" array.'};
  }
  if (!obj.control || typeof obj.control !== 'object') {
    return {valid: false, error: 'Backup is missing "control" parameter configuration.'};
  }
  if (!Array.isArray(obj.dimMaster)) {
    return {valid: false, error: 'Backup is missing "dimMaster" master data table.'};
  }
  if (!obj.plan2829 || typeof obj.plan2829 !== 'object') {
    return {valid: false, error: 'Backup is missing "plan2829" planning inputs.'};
  }
  if (!Array.isArray(obj.mixOverrides)) {
    return {valid: false, error: 'Backup is missing "mixOverrides" configuration.'};
  }

  // Validate essential fact row shape
  for (let i = 0; i < obj.factData.length; i++) {
    const r = obj.factData[i] as Record<string, unknown>;
    if (
      typeof r.project !== 'string' ||
      (r.scenario !== 'BU' && r.scenario !== 'AC') ||
      (r.view !== 'Governance' && r.view !== 'P&L') ||
      typeof r.monthNum !== 'number' ||
      typeof r.pdDays !== 'number' ||
      typeof r.unitRate !== 'number'
    ) {
      return {
        valid: false,
        error: `Invalid factData record at index ${i}. Check scenario, view, monthNum, pdDays, and unitRate fields.`,
      };
    }
  }

  const candidate = obj as unknown as WorkbookState;
  return {
    valid: true,
    state: {
      ...candidate,
      schemaVersion: typeof candidate.schemaVersion === 'number' ? candidate.schemaVersion : 1,
      lastSavedIso: new Date().toISOString(),
      validProjects: Array.isArray(candidate.validProjects)
        ? candidate.validProjects
        : Array.from(new Set(candidate.factData.map((f) => f.project))),
    },
  };
}

export const CSV_HEADERS = [
  'FiscalYear',
  'MonthNum',
  'Scenario',
  'View',
  'Project',
  'ResourceType',
  'Country',
  'Profile',
  'PD_Days',
  'Unit_Rate',
  'PD_Cost',
  'CAPEX_Pct',
] as const;

export function generateCsvTemplate(): string {
  const sampleRows = [
    [
      '2027',
      '10',
      'AC',
      'Governance',
      'Core Banking Modernization',
      'Internal',
      'CH',
      'Senior',
      '48.5',
      '1365',
      '66202.5',
      '0',
    ],
    [
      '2027',
      '10',
      'AC',
      'P&L',
      'Core Banking Modernization',
      'Internal',
      'CH',
      'Senior',
      '47.5',
      '1280',
      '60800',
      '0.72',
    ],
  ];
  return [CSV_HEADERS.join(','), ...sampleRows.map((r) => r.join(','))].join('\n');
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface CsvParseResult {
  rows: FactRow[];
  errors: string[];
}

export function parseFactCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      errors: [
        'CSV input must contain a header row followed by at least one data row.',
      ],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const colIndex = (name: string): number => headers.indexOf(name.toLowerCase());

  const requiredCols = [
    'fiscalyear',
    'monthnum',
    'scenario',
    'view',
    'project',
    'resourcetype',
    'country',
    'profile',
    'pd_days',
    'unit_rate',
  ];

  const missing = requiredCols.filter((c) => colIndex(c) === -1);
  if (missing.length > 0) {
    return {
      rows: [],
      errors: [
        `Missing required CSV columns: ${missing.join(', ')}. Expected headers: ${CSV_HEADERS.join(', ')}.`,
      ],
    };
  }

  const rows: FactRow[] = [];
  const errors: string[] = [];
  const costIdx = colIndex('pd_cost');
  const capexIdx = colIndex('capex_pct');

  for (let lineIdx = 1; lineIdx < lines.length; lineIdx++) {
    const cols = splitCsvLine(lines[lineIdx]);
    const rowNum = lineIdx + 1;

    const fiscalYear = Number(cols[colIndex('fiscalyear')]);
    const monthNum = Number(cols[colIndex('monthnum')]);
    const scenarioRaw = cols[colIndex('scenario')];
    const viewRaw = cols[colIndex('view')];
    const project = cols[colIndex('project')];
    const resRaw = cols[colIndex('resourcetype')];
    const country = cols[colIndex('country')]?.toUpperCase();
    const profile = cols[colIndex('profile')];
    const pdDays = Number(cols[colIndex('pd_days')]);
    const unitRate = Number(cols[colIndex('unit_rate')]);
    const rawCost =
      costIdx !== -1 && cols[costIdx] !== '' && cols[costIdx] !== undefined
        ? Number(cols[costIdx])
        : pdDays * unitRate;
    const rawCapex =
      capexIdx !== -1 && cols[capexIdx] !== '' && cols[capexIdx] !== undefined
        ? Number(cols[capexIdx])
        : 0;

    if (!Number.isInteger(fiscalYear) || fiscalYear < 2020 || fiscalYear > 2035) {
      errors.push(`Row ${rowNum}: Invalid FiscalYear "${cols[colIndex('fiscalyear')]}".`);
      continue;
    }
    if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
      errors.push(`Row ${rowNum}: MonthNum must be an integer between 1 and 12.`);
      continue;
    }
    if (scenarioRaw !== 'BU' && scenarioRaw !== 'AC') {
      errors.push(`Row ${rowNum}: Scenario must be "BU" or "AC" (received "${scenarioRaw}").`);
      continue;
    }
    if (viewRaw !== 'Governance' && viewRaw !== 'P&L') {
      errors.push(`Row ${rowNum}: View must be "Governance" or "P&L" (received "${viewRaw}").`);
      continue;
    }
    if (!project) {
      errors.push(`Row ${rowNum}: Project cannot be empty.`);
      continue;
    }
    if (resRaw !== 'Internal' && resRaw !== 'External') {
      errors.push(`Row ${rowNum}: ResourceType must be "Internal" or "External" (received "${resRaw}").`);
      continue;
    }
    if (!country || !profile) {
      errors.push(`Row ${rowNum}: Country and Profile are required.`);
      continue;
    }
    if (!Number.isFinite(pdDays) || !Number.isFinite(unitRate)) {
      errors.push(`Row ${rowNum}: PD_Days and Unit_Rate must be valid numbers.`);
      continue;
    }
    if (!Number.isFinite(rawCost) || !Number.isFinite(rawCapex)) {
      errors.push(`Row ${rowNum}: PD_Cost and CAPEX_Pct must be valid numbers.`);
      continue;
    }

    // Normalize percentage if entered as e.g. 65 instead of 0.65 only when explicitly > 1?
    // Keep exact value so CHK-05 can catch out-of-range CAPEX% if > 1.
    rows.push({
      id: `csv-${Date.now()}-${lineIdx}`,
      fiscalYear,
      monthNum,
      monthName: getMonthName(monthNum),
      scenario: scenarioRaw as Scenario,
      view: viewRaw as ViewMode,
      project,
      resourceType: resRaw as ResourceType,
      country,
      profile,
      pdDays,
      unitRate,
      pdCost: Math.round(rawCost * 100) / 100,
      capexPct: viewRaw === 'P&L' ? rawCapex : 0,
    });
  }

  return {rows, errors};
}
