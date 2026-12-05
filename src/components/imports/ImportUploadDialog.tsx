import React from 'react';
import { DropdownSelect } from '../DropdownSelect';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import type { ImportModule } from '../../types/imports';
import { DATE_FORMAT_OPTIONS, isPdfModule, MODULE_OPTIONS } from './importConstants';

interface AccountOption {
  value: string;
  label: string;
}

interface ImportUploadDialogProps {
  open: boolean;
  onClose: () => void;
  module: ImportModule | '';
  onSelectModule: (nextModule: ImportModule) => void;
  targetAccountId: string;
  onTargetAccountChange: (value: string) => void;
  targetAccountOptions: AccountOption[];
  brokerageAccountOptions: AccountOption[];
  walletAccountOptions: AccountOption[];
  filePassword: string;
  onFilePasswordChange: (value: string) => void;
  dateFormat: string;
  onDateFormatChange: (value: string) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  isDownloadingTemplate: boolean;
  onDownloadTemplate: () => void;
  isUploading: boolean;
  isUploadMutationError: boolean;
  uploadError: string | null;
  onUpload: () => void;
}

export const ImportUploadDialog: React.FC<ImportUploadDialogProps> = ({
  open,
  onClose,
  module,
  onSelectModule,
  targetAccountId,
  onTargetAccountChange,
  targetAccountOptions,
  brokerageAccountOptions,
  walletAccountOptions,
  filePassword,
  onFilePasswordChange,
  dateFormat,
  onDateFormatChange,
  file,
  onFileChange,
  isDownloadingTemplate,
  onDownloadTemplate,
  isUploading,
  isUploadMutationError,
  uploadError,
  onUpload,
}) => (
  <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
      <DialogHeader className="pb-4 mb-4 border-b border-slate-800">
        <DialogTitle>New Import</DialogTitle>
      </DialogHeader>
      {open && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-300">Select module</label>
            <select
              data-testid="imports-module-select"
              value={module}
              onChange={(e) => onSelectModule(e.target.value as ImportModule)}
              className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="" disabled>
                Select module
              </option>
              {MODULE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} data-testid={opt.testId}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {module === 'spending-transactions' && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-300">
                Target account (Optional)
              </label>
              <DropdownSelect
                testId="imports-target-account"
                value={targetAccountId}
                onChange={onTargetAccountChange}
                options={targetAccountOptions}
                placeholder="No target account"
                clearLabel="No target account"
                showSearch
                sortByLabel
              />
              <p className="text-xs text-slate-500">
                Used for rows with no (matching) account name, before falling back to the workspace
                default spending account.
              </p>
            </div>
          )}

          {module === 'finance-account-statement' && (
            <>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-slate-300">
                  Wallet / bank account
                </label>
                <DropdownSelect
                  testId="imports-target-account-statement"
                  value={targetAccountId}
                  onChange={onTargetAccountChange}
                  options={walletAccountOptions}
                  placeholder="Select the account this statement belongs to"
                  showSearch
                  sortByLabel
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-slate-300">Date format</label>
                <select
                  data-testid="imports-statement-date-format"
                  value={dateFormat}
                  onChange={(e) => onDateFormatChange(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  <option value="" disabled>
                    Select the date format used in your CSV
                  </option>
                  {DATE_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  Applied to every row in the file — no bank-specific fixtures, adapt your export to
                  one of these formats.
                </p>
              </div>
            </>
          )}

          {isPdfModule(module) && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-300">
                Target brokerage account
              </label>
              <DropdownSelect
                testId="imports-target-account-brokerage"
                value={targetAccountId}
                onChange={onTargetAccountChange}
                options={brokerageAccountOptions}
                placeholder="Select a brokerage account"
                showSearch
                sortByLabel
              />
              <p className="text-xs text-slate-500">
                Every {module === 'investing-cams-cas' ? 'transaction' : 'holding'} in the statement
                is bound to this account.
              </p>
            </div>
          )}

          {module === 'investing-demat-cas' && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-300">Statement password</label>
              <input
                data-testid="imports-file-password"
                type="password"
                value={filePassword}
                onChange={(e) => onFilePasswordChange(e.target.value)}
                placeholder="PAN-derived password printed on your NSDL statement"
                className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
              <p className="text-xs text-slate-500">
                Used in memory only to open the PDF — never stored or logged.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-300">
              {isPdfModule(module) ? 'Choose PDF File' : 'Choose CSV/Excel File'}
            </label>
            <input
              data-testid="imports-file-input"
              key={file ? `selected-${file.name}-${file.lastModified}` : 'no-file-selected'}
              type="file"
              accept={
                isPdfModule(module)
                  ? '.pdf,application/pdf'
                  : '.csv,text/csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
              }
              onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
              className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="flex gap-3 pt-3">
            {!isPdfModule(module) && (
              <button
                data-testid="imports-download-template"
                type="button"
                onClick={onDownloadTemplate}
                disabled={!module || isDownloadingTemplate}
                className="flex-1 h-10 rounded-lg border border-slate-600 bg-slate-900 px-4 text-xs font-semibold text-slate-100 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDownloadingTemplate ? 'Downloading...' : 'Download template'}
              </button>
            )}

            <button
              data-testid="imports-upload-validate"
              type="button"
              onClick={onUpload}
              disabled={
                !module ||
                !file ||
                isUploading ||
                (isPdfModule(module) && !targetAccountId) ||
                (module === 'finance-account-statement' && (!targetAccountId || !dateFormat))
              }
              className="flex-1 h-10 rounded-lg bg-cyan-600 px-4 text-xs font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? 'Validating...' : 'Upload + validate'}
            </button>
          </div>

          {uploadError ? (
            <p className="mt-2 text-sm text-rose-300" data-testid="imports-upload-error">
              {uploadError}
            </p>
          ) : isUploadMutationError ? (
            <p className="mt-2 text-sm text-rose-300">
              Import validation failed to submit. Check file and try again.
            </p>
          ) : null}
        </div>
      )}
    </DialogContent>
  </Dialog>
);
