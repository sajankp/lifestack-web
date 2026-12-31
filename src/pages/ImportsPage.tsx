import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import { PageHero } from '../components/layout/PageHero';
import { PageShell } from '../components/layout/PageShell';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { useToast } from '../components/ui/toast';
import { ImportDetailSection } from '../components/imports/ImportDetailSection';
import { ImportUploadDialog } from '../components/imports/ImportUploadDialog';
import {
  IMPORT_MODULES,
  importStatusLabel,
  isLikelyUuid,
  isPdfModule,
  lifecycleCopy,
} from '../components/imports/importConstants';
import { importsService } from '../services/imports';
import { financeService } from '../services/finance';
import { spendingService } from '../services/spending';
import { trackEvent } from '../lib/analytics';
import type { ImportModule, ImportValidateResponse } from '../types/imports';
import { formatNumber } from '../utils/numberFormat';
import { mutationInvalidations } from '../lib/queryKeys';
import { useDisplayProfile } from '../hooks/useDisplayProfile';

export const ImportsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const displayProfile = useDisplayProfile();
  const formatDisplayNumber = (
    value: unknown,
    maximumFractionDigits = displayProfile.decimalPlaces,
    minimumFractionDigits = displayProfile.decimalPlaces,
  ) => {
    if (typeof value !== 'number' && typeof value !== 'string') return '-';
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return '-';
    return formatNumber(
      numericValue,
      displayProfile.locale,
      maximumFractionDigits,
      minimumFractionDigits,
    );
  };
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const importBasePath = location.pathname.startsWith('/settings/data/imports')
    ? '/settings/data/imports'
    : '/imports';
  const routeModule = location.pathname.startsWith(`${importBasePath}/`)
    ? location.pathname.slice(`${importBasePath}/`.length)
    : '';
  const legacyModule = searchParams.get('module') ?? '';
  const initialModule = (
    IMPORT_MODULES.has(routeModule as ImportModule)
      ? routeModule
      : IMPORT_MODULES.has(legacyModule as ImportModule)
        ? legacyModule
        : ''
  ) as ImportModule | '';
  const [module, setModule] = useState<ImportModule | ''>(initialModule);
  const targetAccountParam =
    searchParams.get('target_account_id') ?? searchParams.get('account_id') ?? '';
  const shouldOpenUpload =
    searchParams.get('upload') === 'true' || searchParams.get('new') === 'true';

  const [file, setFile] = useState<File | null>(null);
  const [targetAccountId, setTargetAccountId] = useState(targetAccountParam);
  const [filePassword, setFilePassword] = useState('');
  const [dateFormat, setDateFormat] = useState(
    initialModule === 'finance-account-statement' ? 'yyyy-MM-dd' : '',
  );
  const [selectedImportId, setSelectedImportId] = useState<string | null>(null);
  const [latestValidation, setLatestValidation] = useState<ImportValidateResponse | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(shouldOpenUpload);

  useEffect(() => {
    if (initialModule) {
      setModule(initialModule);
      if (initialModule === 'finance-account-statement') {
        setDateFormat((prev) => prev || 'yyyy-MM-dd');
      }
    }
    if (targetAccountParam) {
      setTargetAccountId(targetAccountParam);
    }
    if (shouldOpenUpload) {
      setIsUploadModalOpen(true);
    }
  }, [initialModule, targetAccountParam, shouldOpenUpload]);

  useEffect(() => {
    const isImportsRoot =
      location.pathname === importBasePath || location.pathname === `${importBasePath}/`;
    const isUnknownImportBranch =
      location.pathname.startsWith(`${importBasePath}/`) &&
      !IMPORT_MODULES.has(routeModule as ImportModule);
    if (!isImportsRoot && !isUnknownImportBranch) return;
    if (legacyModule && IMPORT_MODULES.has(legacyModule as ImportModule)) {
      navigate(`${importBasePath}/${legacyModule}`, { replace: true });
    } else if (isUnknownImportBranch) {
      navigate(importBasePath, { replace: true });
    }
  }, [importBasePath, legacyModule, location.pathname, navigate, routeModule]);

  const { data: accountsResponse } = useQuery({
    queryKey: ['finance', 'accounts', 'imports'],
    queryFn: () => financeService.getAccounts(200, 0),
  });
  const { data: categoriesResponse } = useQuery({
    queryKey: ['spending', 'categories', 'imports'],
    queryFn: () => spendingService.getCategories(200, 0),
  });

  const targetAccountOptions = useMemo(
    () =>
      (accountsResponse?.items ?? [])
        .filter((account) => account.is_active)
        .map((account) => ({
          value: account.public_id,
          label: `${account.name} (${account.account_type.replace('_', ' ')})`,
        })),
    [accountsResponse?.items],
  );
  const brokerageAccountOptions = useMemo(
    () =>
      (accountsResponse?.items ?? [])
        .filter((account) => account.is_active && account.account_type === 'brokerage')
        .map((account) => ({ value: account.public_id, label: account.name })),
    [accountsResponse?.items],
  );
  const walletAccountOptions = useMemo(
    () =>
      (accountsResponse?.items ?? [])
        .filter((account) => account.is_active && account.account_type !== 'brokerage')
        .map((account) => ({
          value: account.public_id,
          label: `${account.name} (${account.account_type.replace('_', ' ')})`,
        })),
    [accountsResponse?.items],
  );

  const { data: importsResponse, isLoading: isLoadingImports } = useQuery({
    queryKey: ['imports', 'list'],
    queryFn: () => importsService.listImports(20, 0),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const hasPending = items.some((item) => {
        if (item.status === 'committing') return true;
        if (item.status !== 'uploaded') return false;
        const startedAtMs = new Date(item.started_at).getTime();
        const ageMs = Date.now() - startedAtMs;
        return !isNaN(ageMs) && ageMs < 120000;
      });
      return hasPending ? 1500 : false;
    },
  });

  const detailQuery = useQuery({
    queryKey: ['imports', 'detail', selectedImportId],
    queryFn: () => importsService.getImportDetail(selectedImportId as string),
    enabled: Boolean(selectedImportId),
    refetchInterval: (query) => {
      const status = query.state.data?.import_batch?.status;
      if (status === 'uploaded' || status === 'committing') return 1500;
      return false;
    },
  });

  const categoryNameById = useMemo(
    () =>
      new Map(
        (categoriesResponse?.items ?? []).map((category) => [category.public_id, category.name]),
      ),
    [categoriesResponse?.items],
  );

  const activeDetail = useMemo(() => {
    if (detailQuery.data) return detailQuery.data;
    if (latestValidation && latestValidation.import_batch.public_id === selectedImportId) {
      return latestValidation;
    }
    return null;
  }, [detailQuery.data, latestValidation, selectedImportId]);

  const resolvePreviewCategory = (payload: Record<string, unknown>): string => {
    const categoryName =
      typeof payload.category_name === 'string' ? payload.category_name.trim() : '';
    const categoryId = typeof payload.category_id === 'string' ? payload.category_id.trim() : '';

    if (categoryId && categoryNameById.has(categoryId)) {
      return categoryNameById.get(categoryId) as string;
    }
    if (categoryName && categoryNameById.has(categoryName)) {
      return categoryNameById.get(categoryName) as string;
    }
    if (categoryName && !isLikelyUuid(categoryName)) {
      return categoryName;
    }
    return '-';
  };

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!module) throw new Error('Module is required');
      const needsTargetAccount =
        module === 'spending-transactions' ||
        module === 'finance-account-statement' ||
        isPdfModule(module);
      return importsService.uploadAndValidate(
        module,
        file as File,
        needsTargetAccount ? targetAccountId || undefined : undefined,
        module === 'investing-demat-cas' ? filePassword || undefined : undefined,
        module === 'finance-account-statement' ? dateFormat || undefined : undefined,
      );
    },
    onSuccess: (data) => {
      setLatestValidation(data);
      setSelectedImportId(data.import_batch.public_id);
      setFile(null);
      setTargetAccountId('');
      setFilePassword('');
      setDateFormat('');
      setUploadError(null);
      setIsUploadModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['imports', 'list'] });
    },
  });

  const handleUpload = () => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds the maximum limit of 10MB.');
      return;
    }
    const fileExt = file.name.toLowerCase();
    if (isPdfModule(module)) {
      if (!fileExt.endsWith('.pdf')) {
        setUploadError('Invalid file format. Please upload a PDF file.');
        return;
      }
      if (!targetAccountId) {
        setUploadError('Select a target brokerage account.');
        return;
      }
    } else if (!fileExt.endsWith('.csv') && !fileExt.endsWith('.xlsx')) {
      setUploadError('Invalid file format. Please upload a CSV or XLSX file.');
      return;
    }
    if (module === 'finance-account-statement') {
      if (!targetAccountId) {
        setUploadError('Select the wallet/bank account this statement belongs to.');
        return;
      }
      if (!dateFormat) {
        setUploadError('Select the date format used in this statement.');
        return;
      }
    }
    setUploadError(null);
    uploadMutation.mutate();
  };

  const commitMutation = useMutation({
    mutationFn: (importPublicId: string) => importsService.commitImport(importPublicId),
    onMutate: (importPublicId) => {
      setLatestValidation((previous) => {
        if (!previous || previous.import_batch.public_id !== importPublicId) return previous;
        return {
          ...previous,
          import_batch: { ...previous.import_batch, status: 'committing' },
        };
      });

      queryClient.setQueryData(
        ['imports', 'detail', importPublicId],
        (previous: ImportValidateResponse) => {
          if (!previous) return previous;
          return {
            ...previous,
            import_batch: { ...previous.import_batch, status: 'committing' },
          };
        },
      );

      queryClient.setQueryData(
        ['imports', 'list'],
        (previous: { items?: Array<Record<string, unknown>> } | undefined) => {
          if (!previous?.items) return previous;
          return {
            ...previous,
            items: previous.items.map((item) =>
              item.public_id === importPublicId ? { ...item, status: 'committing' } : item,
            ),
          };
        },
      );
    },
    onSuccess: async (data, importPublicId) => {
      setLatestValidation((previous) => {
        if (!previous || previous.import_batch.public_id !== importPublicId) return previous;
        return {
          ...previous,
          import_batch: { ...previous.import_batch, ...data.import_batch },
        };
      });

      queryClient.setQueryData(
        ['imports', 'detail', importPublicId],
        (previous: ImportValidateResponse) => {
          if (!previous) return previous;
          return {
            ...previous,
            import_batch: { ...previous.import_batch, ...data.import_batch },
          };
        },
      );

      queryClient.setQueryData(
        ['imports', 'list'],
        (previous: { items?: Array<Record<string, unknown>> } | undefined) => {
          if (!previous?.items) return previous;
          return {
            ...previous,
            items: previous.items.map((item) =>
              item.public_id === importPublicId ? { ...item, ...data.import_batch } : item,
            ),
          };
        },
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['imports', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['imports', 'detail', importPublicId] }),
        ...mutationInvalidations.importBatch.map((key) =>
          queryClient.invalidateQueries({ queryKey: [...key] }),
        ),
      ]);
      trackEvent('import_completed');
      showToast('Import applied', 'success');
    },
    onError: () => showToast('Apply failed. Refresh import details and retry.', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (importPublicId: string) => importsService.deleteImport(importPublicId),
    onSuccess: async (_, importPublicId) => {
      if (selectedImportId === importPublicId) {
        setSelectedImportId(null);
        setLatestValidation(null);
      }
      setIsDeleteConfirmOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['imports', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['imports', 'detail', importPublicId] }),
        ...mutationInvalidations.importBatch.map((key) =>
          queryClient.invalidateQueries({ queryKey: [...key] }),
        ),
      ]);
      showToast('Import removed', 'success');
    },
  });

  const handleTemplateDownload = async () => {
    if (!module || isDownloadingTemplate) return;
    try {
      setIsDownloadingTemplate(true);
      const content = await importsService.downloadTemplate(module);
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${module}-template.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  return (
    <PageShell>
      <PageHero
        title="Import"
        subtitle="Upload CSV templates for transactions, budgets, holdings, and account activity."
        actions={
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-cyan-600 px-5 text-sm font-semibold text-white hover:bg-cyan-500"
          >
            <Plus className="h-4 w-4" />
            New Import
          </button>
        }
      />

      <ImportUploadDialog
        open={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        module={module}
        onSelectModule={(nextModule) => {
          setModule(nextModule);
          navigate(`${importBasePath}/${nextModule}`);
          setTargetAccountId('');
          setFilePassword('');
          setDateFormat(nextModule === 'finance-account-statement' ? 'yyyy-MM-dd' : '');
          setFile(null);
          setUploadError(null);
        }}
        targetAccountId={targetAccountId}
        onTargetAccountChange={setTargetAccountId}
        targetAccountOptions={targetAccountOptions}
        brokerageAccountOptions={brokerageAccountOptions}
        walletAccountOptions={walletAccountOptions}
        filePassword={filePassword}
        onFilePasswordChange={setFilePassword}
        dateFormat={dateFormat}
        onDateFormatChange={setDateFormat}
        file={file}
        onFileChange={(selectedFile) => {
          setFile(selectedFile);
          setUploadError(null);
        }}
        isDownloadingTemplate={isDownloadingTemplate}
        onDownloadTemplate={() => void handleTemplateDownload()}
        isUploading={uploadMutation.isPending}
        isUploadMutationError={uploadMutation.isError}
        uploadError={uploadError}
        onUpload={handleUpload}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Recent imports</h2>
          {isLoadingImports ? <p className="text-slate-400">Loading imports...</p> : null}
          <div className="space-y-2">
            {!isLoadingImports && (importsResponse?.items.length ?? 0) === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-800/30 p-6 text-center">
                <p className="text-slate-300">No import batches yet.</p>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a module and upload your first CSV.
                </p>
              </div>
            ) : null}
            {importsResponse?.items.map((item) => (
              <button
                data-testid={`imports-list-item-${item.public_id}`}
                key={item.public_id}
                type="button"
                onClick={() => setSelectedImportId(item.public_id)}
                className={`w-full rounded-lg border px-3 py-3 text-left ${
                  selectedImportId === item.public_id
                    ? 'border-cyan-500 bg-cyan-950/30'
                    : 'border-slate-700 bg-slate-800/30 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">{item.filename}</span>
                  <span className="text-xs text-slate-300">{importStatusLabel(item.status)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {item.module} • rows {item.valid_rows}/{item.total_rows} valid • errors{' '}
                  {item.error_rows}
                </p>
              </button>
            ))}
          </div>
        </section>

        <ImportDetailSection
          selectedImportId={selectedImportId}
          activeDetail={activeDetail}
          isCommitPending={commitMutation.isPending}
          isCommitError={commitMutation.isError}
          isDeletePending={deleteMutation.isPending}
          onCommit={(publicId) => commitMutation.mutate(publicId)}
          onOpenDeleteConfirm={() => setIsDeleteConfirmOpen(true)}
          resolvePreviewCategory={resolvePreviewCategory}
          formatDisplayNumber={formatDisplayNumber}
        />
      </div>

      <ConfirmDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        title={
          activeDetail?.import_batch.status === 'completed'
            ? 'Roll back import?'
            : 'Delete import batch?'
        }
        description={
          activeDetail
            ? lifecycleCopy(activeDetail.import_batch.status).description
            : 'This cannot be undone.'
        }
        confirmLabel={activeDetail?.import_batch.status === 'completed' ? 'Roll back' : 'Delete'}
        pendingLabel={
          activeDetail?.import_batch.status === 'completed' ? 'Rolling back…' : 'Deleting…'
        }
        isPending={deleteMutation.isPending}
        isError={deleteMutation.isError}
        errorMessage="Delete or rollback failed. Refresh import details and retry."
        onConfirm={() => activeDetail && deleteMutation.mutate(activeDetail.import_batch.public_id)}
      />
    </PageShell>
  );
};
