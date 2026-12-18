import React, {useRef, useState} from 'react';
import {
  CSV_HEADERS,
  generateCsvTemplate,
  parseFactCsv,
  validateBackupPayload,
} from '../../engine/csvAndBackup';
import {FactRow, WorkbookState} from '../../engine/types';

export const BulkCsvImportModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onImport: (rows: FactRow[], mode: 'append' | 'replace') => void;
}> = ({open, onClose, onImport}) => {
  const [csvText, setCsvText] = useState('');
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [errors, setErrors] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<FactRow[] | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleParse = (text: string) => {
    setCsvText(text);
    if (!text.trim()) {
      setErrors([]);
      setParsedRows(null);
      return;
    }
    const res = parseFactCsv(text);
    setErrors(res.errors);
    setParsedRows(res.rows);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleParse(content);
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([generateCsvTemplate()], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IT-Cost-Fact-Data-Template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    const res = parseFactCsv(csvText);
    setErrors(res.errors);
    setParsedRows(res.rows);
    if (res.errors.length === 0 && res.rows.length > 0) {
      onImport(res.rows, mode);
      setCsvText('');
      setParsedRows(null);
      setErrors([]);
      onClose();
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="modal-panel">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="csv-modal-title" className="section-title">
              Bulk CSV Import — 05_Input_Data
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-1">
              Upload or paste standardized fact records into tbl_Fact_Data. All
              downstream engines recalculate immediately.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            aria-label="Close Bulk CSV Import dialog"
          >
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileRef.current?.click()}
            >
              Choose CSV File
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleDownloadTemplate}
            >
              Download Template
            </button>
          </div>

          <div className="segmented-group" role="group" aria-label="Import Mode">
            <button
              type="button"
              className={`segmented-btn ${mode === 'append' ? 'segmented-btn-active' : ''}`}
              onClick={() => setMode('append')}
            >
              Append Rows
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'replace' ? 'segmented-btn-active' : ''}`}
              onClick={() => setMode('replace')}
            >
              Replace Table
            </button>
          </div>
        </div>

        <label className="block mb-3">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1">
            CSV Content ({CSV_HEADERS.join(', ')})
          </span>
          <textarea
            rows={7}
            className="editable-input w-full font-mono text-[12px]"
            placeholder={generateCsvTemplate()}
            value={csvText}
            onChange={(e) => handleParse(e.target.value)}
          />
        </label>

        {errors.length > 0 && (
          <div
            role="alert"
            className="mb-3 p-3 rounded-[var(--radius-sm)] bg-[var(--anomaly-bg)] text-[var(--danger)] text-[12px]"
          >
            <p className="font-semibold mb-1">
              CSV validation failed ({errors.length}{' '}
              {errors.length === 1 ? 'issue' : 'issues'}):
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              {errors.slice(0, 5).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {errors.length === 0 && parsedRows && parsedRows.length > 0 && (
          <div className="mb-3 p-3 rounded-[var(--radius-sm)] bg-[var(--insight-bg)] text-[var(--brand)] text-[12px]">
            Validated <strong>{parsedRows.length.toLocaleString('en-US')}</strong>{' '}
            fact rows ready to {mode === 'append' ? 'append to' : 'replace'}{' '}
            tbl_Fact_Data.
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!parsedRows || parsedRows.length === 0 || errors.length > 0}
            onClick={handleConfirm}
          >
            Import {parsedRows && parsedRows.length > 0 ? `${parsedRows.length} Rows` : 'CSV'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ImportBackupModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onRestore: (state: WorkbookState) => void;
}> = ({open, onClose, onRestore}) => {
  const [error, setError] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<WorkbookState | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ''));
        const validation = validateBackupPayload(parsed);
        if (!validation.valid) {
          setError(validation.error);
          setCandidate(null);
        } else {
          setError(null);
          setCandidate(validation.state);
        }
      } catch {
        setError('Unable to parse file as JSON. Please select a valid backup .json file.');
        setCandidate(null);
      }
    };
    reader.readAsText(file);
  };

  const handleConfirm = () => {
    if (!candidate) return;
    onRestore(candidate);
    setCandidate(null);
    setError(null);
    setFileName('');
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="modal-panel">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="backup-modal-title" className="section-title">
              Import Workbook Backup
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-1">
              Restore a previously exported JSON backup file. Structure and
              required tables are validated before overwriting local data.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            aria-label="Close Import Backup dialog"
          >
            Close
          </button>
        </div>

        <div className="mb-4">
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFile}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileRef.current?.click()}
          >
            Select JSON Backup File
          </button>
          {fileName && (
            <span className="ml-3 text-[12px] text-[var(--muted)]">
              {fileName}
            </span>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-[var(--radius-sm)] bg-[var(--anomaly-bg)] text-[var(--danger)] text-[12px]"
          >
            {error}
          </div>
        )}

        {candidate && (
          <div className="mb-4 p-3 rounded-[var(--radius-sm)] bg-[var(--insight-bg)] text-[var(--brand)] text-[12px]">
            Backup validated: <strong>{candidate.factData.length.toLocaleString('en-US')}</strong>{' '}
            fact rows, <strong>{candidate.dimMaster.length}</strong> master dimensions, and
            2028–2029 planning assumptions ready to restore.
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!candidate}
            onClick={handleConfirm}
          >
            Restore Backup
          </button>
        </div>
      </div>
    </div>
  );
};

export const ResetConfirmModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({open, onClose, onConfirm}) => {
  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="modal-panel max-w-[460px]">
        <h2 id="reset-modal-title" className="section-title mb-2">
          Reset Workbook to Initial Data?
        </h2>
        <p className="text-[13px] text-[var(--body-text)] mb-5">
          This will discard all manual edits, imported CSV records, parameter
          changes, and mix overrides stored in your browser and restore the
          default FY2027 baseline model.
        </p>
        <div className="flex items-center justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Confirm Reset
          </button>
        </div>
      </div>
    </div>
  );
};
