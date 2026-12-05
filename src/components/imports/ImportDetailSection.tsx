import React from 'react';
import { Link } from 'react-router';
import type { ImportErrorItem, ImportValidateResponse } from '../../types/imports';
import { formatAdvisoryEntry, importStatusLabel, lifecycleCopy } from './importConstants';
import { ImportPreviewTable } from './ImportPreviewTable';

interface ImportDetailSectionProps {
  selectedImportId: string | null;
  activeDetail: ImportValidateResponse | null;
  isCommitPending: boolean;
  isCommitError: boolean;
  isDeletePending: boolean;
  onCommit: (publicId: string) => void;
  onOpenDeleteConfirm: () => void;
  resolvePreviewCategory: (payload: Record<string, unknown>) => string;
  formatDisplayNumber: (
    value: unknown,
    maximumFractionDigits?: number,
    minimumFractionDigits?: number,
  ) => string;
}

export const ImportDetailSection: React.FC<ImportDetailSectionProps> = ({
  selectedImportId,
  activeDetail,
  isCommitPending,
  isCommitError,
  isDeletePending,
  onCommit,
  onOpenDeleteConfirm,
  resolvePreviewCategory,
  formatDisplayNumber,
}) => {
  const errors: ImportErrorItem[] = activeDetail?.errors ?? [];
  const lifecycle = activeDetail ? lifecycleCopy(activeDetail.import_batch.status) : null;
  const canDelete = activeDetail
    ? ['uploaded', 'validated', 'failed_validation', 'completed', 'failed_commit'].includes(
        activeDetail.import_batch.status,
      )
    : false;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
      <h2 className="mb-4 text-lg font-semibold text-white">Import detail</h2>
      {!selectedImportId ? (
        <p className="text-slate-400">Select an import to inspect validation and commit state.</p>
      ) : null}

      {selectedImportId && activeDetail ? (
        <>
          <div className="mb-4 rounded-lg border border-slate-700 bg-slate-800/40 p-3 text-sm text-slate-200">
            <p>
              Module: <span className="font-semibold">{activeDetail.import_batch.module}</span>
            </p>
            <p>
              Status:{' '}
              <span className="font-semibold">
                {importStatusLabel(activeDetail.import_batch.status)}
              </span>
            </p>
            <p>
              Rows: {activeDetail.import_batch.valid_rows}/{activeDetail.import_batch.total_rows}{' '}
              valid
            </p>
            {activeDetail.error_summary ? (
              <p data-testid="imports-error-summary">
                {activeDetail.error_summary.total_errors === 0
                  ? 'No errors'
                  : activeDetail.error_summary.returned_errors <
                      activeDetail.error_summary.total_errors
                    ? `Showing ${activeDetail.error_summary.returned_errors} of ${activeDetail.error_summary.total_errors} errors`
                    : `${activeDetail.error_summary.total_errors} errors`}
              </p>
            ) : null}
          </div>

          {activeDetail.import_batch.status === 'failed_commit' ? (
            <div className="mb-4 rounded-lg border border-rose-700/50 bg-rose-950/40 p-3 text-sm">
              <p className="mb-1 font-semibold text-rose-300">Apply failed</p>
              <p className="text-rose-200">
                {activeDetail.import_batch.commit_error ||
                  'An unexpected error occurred while applying the import.'}
              </p>
            </div>
          ) : null}

          {activeDetail.import_batch.module === 'investing-demat-cas' ? (
            <p className="mb-2 text-xs text-slate-500">
              Applying writes a read-only verification record — it never creates or changes a holding,
              order, or cash balance.
            </p>
          ) : null}

          {activeDetail.import_batch.status === 'validated' ? (
            <button
              data-testid="imports-commit"
              type="button"
              disabled={isCommitPending}
              onClick={() => onCommit(activeDetail.import_batch.public_id)}
              className="mb-4 h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCommitPending ? 'Applying...' : 'Apply import'}
            </button>
          ) : null}
          {isCommitError ? (
            <p className="mb-4 text-sm text-rose-300">
              Apply failed. Refresh import details and retry.
            </p>
          ) : null}

          {lifecycle ? (
            <div className="mb-4 rounded-lg border border-slate-700 bg-slate-950/40 p-3 text-sm text-slate-300">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-100">Recovery</p>
                  <p className="mt-1 text-slate-400">{lifecycle.description}</p>
                </div>
                <button
                  data-testid="imports-delete"
                  type="button"
                  disabled={!canDelete || isDeletePending}
                  onClick={onOpenDeleteConfirm}
                  className="h-10 rounded-lg border border-rose-500/50 px-4 text-sm font-semibold text-rose-200 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isDeletePending ? 'Deleting...' : lifecycle.action}
                </button>
              </div>
            </div>
          ) : null}

          {activeDetail.import_batch.status === 'validated' &&
          activeDetail.preview_rows &&
          activeDetail.preview_rows.length > 0 ? (
            <ImportPreviewTable
              module={activeDetail.import_batch.module}
              previewRows={activeDetail.preview_rows}
              resolvePreviewCategory={resolvePreviewCategory}
              formatDisplayNumber={formatDisplayNumber}
            />
          ) : null}

          {activeDetail.corporate_action_suspected &&
          activeDetail.corporate_action_suspected.length > 0 ? (
            <div className="mb-4 rounded-lg border border-amber-800/50 bg-amber-950/20 p-3 text-sm">
              <p className="mb-1 font-semibold text-amber-300">
                Possible un-applied corporate action
              </p>
              <p className="mb-2 text-xs text-amber-200/80">
                A price or quantity jump this large usually means a split, reverse split, or bonus
                issue was never recorded.{' '}
                <Link to="/investing/orders" className="underline hover:text-amber-100">
                  Record it under Investing → Orders → Corporate actions.
                </Link>
              </p>
              <ul className="space-y-1 text-xs text-amber-100">
                {activeDetail.corporate_action_suspected.map((entry, idx) => (
                  <li key={idx}>{formatAdvisoryEntry(entry)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {activeDetail.skipped && activeDetail.skipped.length > 0 ? (
            <details className="mb-4 rounded-lg border border-slate-700 bg-slate-800/30 p-3 text-sm">
              <summary className="cursor-pointer font-semibold text-slate-300">
                {activeDetail.skipped.length} row{activeDetail.skipped.length === 1 ? '' : 's'}{' '}
                skipped
              </summary>
              <ul className="mt-2 space-y-1 text-xs text-slate-400">
                {activeDetail.skipped.map((entry, idx) => (
                  <li key={idx}>{formatAdvisoryEntry(entry)}</li>
                ))}
              </ul>
            </details>
          ) : null}

          {errors.length > 0 ? (
            <div className="max-h-72 overflow-auto rounded-lg border border-rose-900/60 bg-rose-950/20">
              <table className="min-w-full text-sm">
                <thead className="border-b border-rose-900/60 text-rose-200">
                  <tr>
                    <th className="px-3 py-2 text-left">Row</th>
                    <th className="px-3 py-2 text-left">Field</th>
                    <th className="px-3 py-2 text-left">Error</th>
                    <th className="px-3 py-2 text-left">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((error, idx) => (
                    <tr
                      key={`${error.row_number}-${error.field_name}-${idx}`}
                      className="border-b border-rose-900/30 text-rose-100"
                    >
                      <td className="px-3 py-2">{error.row_number}</td>
                      <td className="px-3 py-2">{error.field_name ?? '-'}</td>
                      <td className="px-3 py-2">{error.message}</td>
                      <td className="px-3 py-2">{error.raw_value ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-emerald-300">No validation errors.</p>
          )}
        </>
      ) : null}
    </section>
  );
};
