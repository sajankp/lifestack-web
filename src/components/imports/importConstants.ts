import type { ImportModule } from '../../types/imports';

export const MODULE_OPTIONS: Array<{ value: ImportModule; label: string; testId?: string }> = [
  { value: 'spending-transactions', label: 'Spending Transactions' },
  { value: 'spending-budgets', label: 'Spending Budgets' },
  { value: 'investing-constituents', label: 'Investing Constituents' },
  { value: 'investing-orders', label: 'Investing Orders', testId: 'import-type-investing-orders' },
  {
    value: 'finance-transfers',
    label: 'Account Transfers',
    testId: 'import-type-finance-transfers',
  },
  {
    value: 'investing-cams-cas',
    label: 'CAMS CAS (Mutual Funds)',
    testId: 'import-type-investing-cams-cas',
  },
  {
    value: 'investing-demat-cas',
    label: 'Demat CAS (Holdings Verification)',
    testId: 'import-type-investing-demat-cas',
  },
  {
    value: 'investing-dividends',
    label: 'Dividend Income',
    testId: 'import-type-investing-dividends',
  },
  {
    value: 'finance-fx-rates',
    label: 'FX Rates History',
    testId: 'import-type-finance-fx-rates',
  },
  {
    value: 'finance-net-worth-history',
    label: 'Net Worth History',
    testId: 'import-type-finance-net-worth-history',
  },
  {
    value: 'finance-account-statement',
    label: 'Bank Statement (Reconciliation)',
    testId: 'import-type-finance-account-statement',
  },
];

export const IMPORT_MODULES = new Set(MODULE_OPTIONS.map((option) => option.value));

// Keep in sync with app/imports/finance_account_statement_import.py::ALLOWED_DATE_FORMATS (spec-078).
export const DATE_FORMAT_OPTIONS = [
  { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD (2026-01-05)' },
  { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY (05/01/2026)' },
  { value: 'dd-MM-yyyy', label: 'DD-MM-YYYY (05-01-2026)' },
  { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY (01/05/2026)' },
  { value: 'dd MMM yyyy', label: 'DD MMM YYYY (05 Jan 2026)' },
];

const PDF_MODULES: ReadonlySet<ImportModule> = new Set([
  'investing-cams-cas',
  'investing-demat-cas',
]);

export const isPdfModule = (m: ImportModule | ''): m is ImportModule =>
  PDF_MODULES.has(m as ImportModule);

export const formatAdvisoryEntry = (entry: Record<string, unknown>): string =>
  Object.entries(entry)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(', ');

export const lifecycleCopy = (status: string) => {
  if (status === 'completed') {
    return {
      action: 'Roll back import',
      description:
        'Rollback deletes records created by this committed import when source metadata is available.',
    };
  }
  if (status === 'validated' || status === 'failed_validation') {
    return {
      action: 'Delete import batch',
      description:
        'Delete the validation batch, uploaded artifact, preview rows, and validation errors.',
    };
  }
  if (status === 'uploaded') {
    return {
      action: 'Delete import batch',
      description:
        'Validation has not produced a result yet. If this batch is stuck here (no progress after a few minutes), it is safe to delete — nothing has been committed.',
    };
  }
  return {
    action: 'Delete import batch',
    description: 'Deletion is available after validation or commit has finished.',
  };
};

const IMPORT_STATUS_LABELS: Record<string, string> = {
  uploaded: 'Uploaded',
  validated: 'Validated',
  failed_validation: 'Validation failed',
  committing: 'Applying',
  completed: 'Completed',
  failed_commit: 'Apply failed',
};

export const importStatusLabel = (status: string | null | undefined): string => {
  if (!status) return '';
  return IMPORT_STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
};

const isHexChar = (char: string): boolean => {
  const code = char.toLowerCase().charCodeAt(0);
  return (code >= 48 && code <= 57) || (code >= 97 && code <= 102);
};

export const isLikelyUuid = (value: string): boolean => {
  if (value.length !== 36) return false;
  if (value[8] !== '-' || value[13] !== '-' || value[18] !== '-' || value[23] !== '-') {
    return false;
  }
  for (let i = 0; i < value.length; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) continue;
    if (!isHexChar(value[i])) return false;
  }
  return true;
};
