import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { financeService } from '../../services/finance';
import { useInvalidatingMutation } from '../../hooks/useInvalidatingMutation';
import { investingService } from '../../services/investing';
import type { InvestingOrder } from '../../services/investing';
import { toNumber } from '../../utils/numberFormat';
import { useDisplayProfile } from '../../hooks/useDisplayProfile';
import { CompactFilterBar, CompactFilterField } from '../../components/filters/CompactFilterBar';
import { mutationInvalidations, queryKeys } from '../../lib/queryKeys';
import { DropdownSelect } from '../../components/DropdownSelect';
import { Button } from '../../components/ui/button';
import { ToggleSwitch } from '../../components/ui/toggle-switch';
import { useToast } from '../../components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import type { Holding, InstrumentType } from '../../types/investing';
import { type IdentifierFieldsValue } from './IdentifierFields';
import {
  deriveBookValue,
  formatLocalDateInput,
  instrumentTypeOptions,
  type SortDir,
} from './format';
import { AccountBreakdownGrid } from './AccountBreakdownGrid';
import { EditHoldingModal, type EditHoldingFormState } from './EditHoldingModal';
import { HoldingsDesktopTable } from './HoldingsDesktopTable';
import { HoldingsMobileList } from './HoldingsMobileList';
import { TradeHistoryModal } from './TradeHistoryModal';
import {
  buildAccountBreakdown,
  EMPTY_IDENTITY,
  extractApiErrorDetail,
  HOLDINGS_PAGE_SIZE,
  identityChanged,
  sortHoldingsList,
  sumHoldingsInReportingCurrency,
} from './holdingsUtils';

const refreshKeys = mutationInvalidations.holding;

interface HoldingsTabProps {
  currencyDisplayPreference: 'symbol' | 'code';
  onEditOrder: (order: InvestingOrder) => void;
  onDeleteOrder: (order: InvestingOrder) => void;
  deleteOrderPending: boolean;
  updateOrderPending: boolean;
}

export const HoldingsTab: React.FC<HoldingsTabProps> = ({
  currencyDisplayPreference,
  onEditOrder,
  onDeleteOrder,
  deleteOrderPending,
  updateOrderPending,
}) => {
  const { locale: displayLocale, decimalPlaces } = useDisplayProfile();
  const { showToast } = useToast();
  const [holdingsAccountFilter, setHoldingsAccountFilter] = useState('');
  const [holdingsCurrencyFilter, setHoldingsCurrencyFilter] = useState('');
  const [holdingsTypeFilter, setHoldingsTypeFilter] = useState('');
  const [holdingsSearch, setHoldingsSearch] = useState('');
  // Keep closed/zeroed positions hidden by default (#191).
  const [hideZeroBookValue, setHideZeroBookValue] = useState(true);
  const [holdingsSortCol, setHoldingsSortCol] = useState('symbol');
  const [holdingsSortDir, setHoldingsSortDir] = useState<SortDir>('asc');
  const [holdingsOffset, setHoldingsOffset] = useState(0);

  const [isEditHoldingModalOpen, setIsEditHoldingModalOpen] = useState(false);
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null);
  const [editHoldingForm, setEditHoldingForm] = useState<EditHoldingFormState>({
    symbol: '',
    quantity: '',
    avg_cost: '',
    currency: 'USD',
    instrument_type: 'stock',
  });
  const [editIdentity, setEditIdentity] = useState<IdentifierFieldsValue>(EMPTY_IDENTITY);
  const [initialIdentity, setInitialIdentity] = useState<IdentifierFieldsValue>(EMPTY_IDENTITY);
  const [editingHoldingInstrumentId, setEditingHoldingInstrumentId] = useState<string | null>(null);
  const [holdingSaveSucceeded, setHoldingSaveSucceeded] = useState(false);
  const [identitySaveError, setIdentitySaveError] = useState<string | null>(null);
  const [isSavingIdentity, setIsSavingIdentity] = useState(false);
  const [pendingDeleteHolding, setPendingDeleteHolding] = useState<Holding | null>(null);
  const [editingPriceHoldingId, setEditingPriceHoldingId] = useState<string | null>(null);
  const [editPriceValue, setEditPriceValue] = useState<string>('');
  const [tradeHistoryHolding, setTradeHistoryHolding] = useState<Holding | null>(null);

  const holdingsRes = useQuery({
    queryKey: queryKeys.investing.holdings(),
    queryFn: () => investingService.getHoldings(200, 0),
  });
  const summary = useQuery({
    queryKey: queryKeys.investing.summary(),
    queryFn: () => investingService.getSummary(),
  });
  const instrumentsRes = useQuery({
    queryKey: queryKeys.investing.instruments(),
    queryFn: () => investingService.getInstruments(),
  });
  const instruments = useMemo(() => instrumentsRes.data ?? [], [instrumentsRes.data]);

  const currenciesRes = useQuery({
    queryKey: queryKeys.finance.currencies(),
    queryFn: () => financeService.getCurrencies(),
  });
  const currencyDropdownOptions = useMemo(
    () => (currenciesRes.data ?? []).map((currency) => ({ value: currency.code, label: currency.code })),
    [currenciesRes.data],
  );

  const accountsRes = useQuery({
    queryKey: queryKeys.finance.accounts(),
    queryFn: () => financeService.getAccounts(200, 0),
  });
  const accountDropdownOptions = useMemo(
    () =>
      (accountsRes.data?.items ?? [])
        .filter((acc) => acc.account_type === 'brokerage')
        .map((acc) => ({ value: acc.public_id, label: acc.name })),
    [accountsRes.data],
  );

  const tradeHistoryRes = useQuery({
    queryKey: queryKeys.investing.ordersByHolding(
      tradeHistoryHolding?.symbol,
      tradeHistoryHolding?.account_id,
    ),
    queryFn: () => {
      if (!tradeHistoryHolding) return Promise.resolve([]);
      return investingService.getOrdersForHolding(
        tradeHistoryHolding.symbol,
        tradeHistoryHolding.account_id,
      );
    },
    enabled: tradeHistoryHolding != null,
  });

  const sortedTradeHistory = useMemo(() => {
    const data = tradeHistoryRes.data ?? [];
    return [...data].sort((a, b) => {
      const timeA = new Date(a.occurred_at).getTime();
      const timeB = new Date(b.occurred_at).getTime();
      return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0);
    });
  }, [tradeHistoryRes.data]);

  const queryClient = useQueryClient();

  const updateHoldingMutation = useInvalidatingMutation(
    async (payload: {
      holding: Holding;
      symbol: string;
      quantity?: number;
      avg_cost?: number;
      currency: string;
      instrument_type: InstrumentType;
    }) =>
      investingService.updateHolding(payload.holding.public_id, {
        symbol: payload.symbol,
        ...(payload.quantity !== undefined ? { quantity: payload.quantity } : {}),
        ...(payload.avg_cost !== undefined ? { avg_cost: payload.avg_cost } : {}),
        currency: payload.currency,
        instrument_type: payload.instrument_type,
      }),
    refreshKeys,
    { successMessage: false, errorMessage: false },
  );

  const saveInstrumentIdentity = async (instrumentPublicId: string) => {
    setIsSavingIdentity(true);
    setIdentitySaveError(null);
    try {
      await investingService.updateInstrument(instrumentPublicId, {
        ticker: editIdentity.ticker.trim() || undefined,
        isin: editIdentity.isin.trim() || undefined,
        exchange: editIdentity.exchange.trim() || undefined,
      });
      for (const key of refreshKeys) {
        queryClient.invalidateQueries({ queryKey: [...key] });
      }
      setHoldingSaveSucceeded(false);
      setSelectedHolding(null);
      setIsEditHoldingModalOpen(false);
      return true;
    } catch (error) {
      setIdentitySaveError(extractApiErrorDetail(error, 'Failed to save identifier fields'));
      setHoldingSaveSucceeded(true);
      return false;
    } finally {
      setIsSavingIdentity(false);
    }
  };

  const deleteHoldingMutation = useInvalidatingMutation(
    (publicId: string) => investingService.deleteHolding(publicId),
    refreshKeys,
    {
      successMessage: 'Holding deleted',
      errorMessage: false,
      onSuccess: () => setPendingDeleteHolding(null),
    },
  );

  const refreshPricesMutation = useInvalidatingMutation(
    () => investingService.refreshPrices(),
    refreshKeys,
    { successMessage: 'Prices refreshed' },
  );

  const submitPricesMutation = useInvalidatingMutation(
    (payload: {
      price_date: string;
      prices: Array<{ holding_public_id: string; unit_price: number }>;
    }) => investingService.submitPrices(payload),
    refreshKeys,
    { successMessage: 'Prices submitted', onSuccess: () => setEditingPriceHoldingId(null) },
  );

  const handleStartEditPrice = (h: Holding) => {
    setEditingPriceHoldingId(h.public_id);
    setEditPriceValue(toNumber(h.current_price ?? h.avg_cost).toString());
  };

  const handleSavePrice = (h: Holding) => {
    const priceNum = Number(editPriceValue);
    if (!Number.isFinite(priceNum) || priceNum <= 0) return;
    submitPricesMutation.mutate({
      price_date: formatLocalDateInput(new Date()),
      prices: [{ holding_public_id: h.public_id, unit_price: priceNum }],
    });
  };

  const holdings = useMemo(() => holdingsRes.data?.items ?? [], [holdingsRes.data]);
  const instrumentBySymbol = useMemo(
    () => new Map(instruments.map((i) => [i.symbol, i])),
    [instruments],
  );

  const handleStartEditHolding = (holding: Holding) => {
    const instrument = instrumentBySymbol.get(holding.symbol);
    const identity: IdentifierFieldsValue = {
      ticker: instrument?.ticker ?? '',
      isin: instrument?.isin ?? '',
      exchange: instrument?.exchange ?? '',
    };
    setSelectedHolding(holding);
    setEditHoldingForm({
      symbol: holding.symbol || '',
      quantity: toNumber(holding.quantity).toString(),
      avg_cost: toNumber(holding.avg_cost).toString(),
      currency: holding.currency || 'USD',
      instrument_type: holding.instrument_type ?? 'stock',
    });
    setEditIdentity(identity);
    setInitialIdentity(identity);
    setEditingHoldingInstrumentId(instrument?.public_id ?? null);
    setHoldingSaveSucceeded(false);
    setIdentitySaveError(null);
    setIsEditHoldingModalOpen(true);
  };

  const onUpdateHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHolding) return;

    if (holdingSaveSucceeded) {
      if (!editingHoldingInstrumentId) return;
      const ok = await saveInstrumentIdentity(editingHoldingInstrumentId);
      if (ok) showToast('Holding updated', 'success');
      return;
    }

    const isOrderDerived = selectedHolding.source_type === 'order';
    const symbol = editHoldingForm.symbol.trim().toUpperCase();
    const currency = editHoldingForm.currency.trim().toUpperCase();
    if (!symbol || !currency) return;

    let qty: number | undefined;
    let cost: number | undefined;
    if (!isOrderDerived) {
      qty = Number(editHoldingForm.quantity);
      cost = Number(editHoldingForm.avg_cost);
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) return;
    }

    try {
      await updateHoldingMutation.mutateAsync({
        holding: selectedHolding,
        symbol,
        quantity: qty,
        avg_cost: cost,
        currency,
        instrument_type: editHoldingForm.instrument_type,
      });
    } catch {
      return;
    }

    if (editingHoldingInstrumentId && identityChanged(editIdentity, initialIdentity)) {
      const ok = await saveInstrumentIdentity(editingHoldingInstrumentId);
      if (ok) showToast('Holding updated', 'success');
      return;
    }

    showToast('Holding updated', 'success');
    setSelectedHolding(null);
    setIsEditHoldingModalOpen(false);
  };

  const filteredHoldings = useMemo(() => {
    const q = holdingsSearch.trim().toLowerCase();
    return holdings.filter((holding) => {
      const accountMatch = !holdingsAccountFilter || holding.account_id === holdingsAccountFilter;
      const currencyMatch =
        !holdingsCurrencyFilter ||
        (holding.currency ?? 'USD').toUpperCase() === holdingsCurrencyFilter.toUpperCase();
      const typeMatch =
        !holdingsTypeFilter || (holding.instrument_type ?? 'stock') === holdingsTypeFilter;
      const bookValueMatch = !hideZeroBookValue || deriveBookValue(holding) !== 0;
      const name = instrumentBySymbol.get(holding.symbol)?.name ?? '';
      const searchMatch =
        !q || holding.symbol.toLowerCase().includes(q) || name.toLowerCase().includes(q);
      return accountMatch && currencyMatch && typeMatch && bookValueMatch && searchMatch;
    });
  }, [
    holdings,
    holdingsAccountFilter,
    holdingsCurrencyFilter,
    holdingsTypeFilter,
    holdingsSearch,
    hideZeroBookValue,
    instrumentBySymbol,
  ]);

  const sortedHoldings = useMemo(
    () => sortHoldingsList(filteredHoldings, holdingsSortCol, holdingsSortDir, summary.data),
    [filteredHoldings, holdingsSortCol, holdingsSortDir, summary.data],
  );

  const maxHoldingsOffset = Math.max(
    0,
    (Math.ceil(sortedHoldings.length / HOLDINGS_PAGE_SIZE) - 1) * HOLDINGS_PAGE_SIZE,
  );
  const safeHoldingsOffset = Math.min(holdingsOffset, maxHoldingsOffset);
  const pagedHoldings = useMemo(
    () => sortedHoldings.slice(safeHoldingsOffset, safeHoldingsOffset + HOLDINGS_PAGE_SIZE),
    [safeHoldingsOffset, sortedHoldings],
  );

  const totalBookCost = useMemo(
    () => sumHoldingsInReportingCurrency(filteredHoldings, deriveBookValue, summary.data),
    [filteredHoldings, summary.data],
  );
  const totalCurrentValue = useMemo(
    () =>
      sumHoldingsInReportingCurrency(
        filteredHoldings,
        (item) => toNumber(item.quantity) * toNumber(item.current_price ?? item.avg_cost),
        summary.data,
      ),
    [filteredHoldings, summary.data],
  );
  const accountBreakdown = useMemo(
    () => buildAccountBreakdown(filteredHoldings),
    [filteredHoldings],
  );

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-3">
          <div
            data-testid="investing-holdings-heading"
            className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <h3 className="font-semibold text-white text-base">Active Holdings</h3>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button
                data-testid="investing-refresh-prices-btn"
                type="button"
                disabled={refreshPricesMutation.isPending}
                onClick={() => refreshPricesMutation.mutate()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshPricesMutation.isPending ? 'animate-spin' : ''}`}
                />
                {refreshPricesMutation.isPending ? 'Syncing close...' : 'Sync Latest Close'}
              </button>
            </div>
          </div>

          <CompactFilterBar
            title="Holdings filters"
            onReset={() => {
              setHoldingsAccountFilter('');
              setHoldingsCurrencyFilter('');
              setHoldingsTypeFilter('');
              setHoldingsSearch('');
              setHideZeroBookValue(true);
            }}
          >
            <CompactFilterField label="Search">
              <input
                type="text"
                data-testid="investing-holdings-search"
                placeholder="Symbol or name…"
                value={holdingsSearch}
                onChange={(e) => setHoldingsSearch(e.target.value)}
                className="w-40 rounded-lg border border-slate-600/70 bg-slate-800/60 px-3 py-1.5 text-sm text-white placeholder:text-slate-500"
              />
            </CompactFilterField>
            <CompactFilterField label="Account">
              <DropdownSelect
                testId="investing-holdings-account-filter"
                value={holdingsAccountFilter}
                options={accountDropdownOptions}
                onChange={setHoldingsAccountFilter}
                placeholder="All accounts"
                clearLabel="All accounts"
              />
            </CompactFilterField>
            <CompactFilterField label="Currency">
              <DropdownSelect
                value={holdingsCurrencyFilter}
                options={currencyDropdownOptions}
                onChange={setHoldingsCurrencyFilter}
                placeholder="All currencies"
                clearLabel="All currencies"
              />
            </CompactFilterField>
            <CompactFilterField label="Asset Type">
              <DropdownSelect
                testId="investing-holdings-type-filter"
                value={holdingsTypeFilter}
                options={instrumentTypeOptions}
                onChange={setHoldingsTypeFilter}
                placeholder="All types"
                clearLabel="All types"
              />
            </CompactFilterField>
            <CompactFilterField label="Book Value">
              <ToggleSwitch
                testId="investing-holdings-hide-zero-book-value"
                checked={hideZeroBookValue}
                onChange={setHideZeroBookValue}
                label="Hide zero book value"
              />
            </CompactFilterField>
          </CompactFilterBar>

          <HoldingsMobileList
            isLoading={holdingsRes.isLoading}
            sortedCount={sortedHoldings.length}
            pagedHoldings={pagedHoldings}
            holdingsSortCol={holdingsSortCol}
            holdingsSortDir={holdingsSortDir}
            onSortColChange={setHoldingsSortCol}
            onToggleSortDir={() => setHoldingsSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            instrumentBySymbol={instrumentBySymbol}
            summary={summary.data}
            currencyDisplayPreference={currencyDisplayPreference}
            displayLocale={displayLocale}
            decimalPlaces={decimalPlaces}
            isDeletePending={deleteHoldingMutation.isPending}
            onEdit={handleStartEditHolding}
            onShowTradeHistory={setTradeHistoryHolding}
            onRequestDelete={setPendingDeleteHolding}
          />

          <HoldingsDesktopTable
            isLoading={holdingsRes.isLoading}
            sortedCount={sortedHoldings.length}
            pagedHoldings={pagedHoldings}
            safeHoldingsOffset={safeHoldingsOffset}
            onPageChange={setHoldingsOffset}
            holdingsSortCol={holdingsSortCol}
            holdingsSortDir={holdingsSortDir}
            onSort={(c, d) => {
              setHoldingsSortCol(c);
              setHoldingsSortDir(d);
            }}
            instrumentBySymbol={instrumentBySymbol}
            summary={summary.data}
            currencyDisplayPreference={currencyDisplayPreference}
            displayLocale={displayLocale}
            decimalPlaces={decimalPlaces}
            editingPriceHoldingId={editingPriceHoldingId}
            editPriceValue={editPriceValue}
            onEditPriceValueChange={setEditPriceValue}
            onStartEditPrice={handleStartEditPrice}
            onSavePrice={handleSavePrice}
            onCancelEditPrice={() => setEditingPriceHoldingId(null)}
            isSubmitPricePending={submitPricesMutation.isPending}
            isDeletePending={deleteHoldingMutation.isPending}
            totalBookCost={totalBookCost}
            totalCurrentValue={totalCurrentValue}
            onEdit={handleStartEditHolding}
            onShowTradeHistory={setTradeHistoryHolding}
            onRequestDelete={setPendingDeleteHolding}
          />
        </div>

        <AccountBreakdownGrid
          rows={accountBreakdown}
          currencyDisplayPreference={currencyDisplayPreference}
          displayLocale={displayLocale}
          decimalPlaces={decimalPlaces}
        />
      </div>

      <TradeHistoryModal
        holding={tradeHistoryHolding}
        isLoading={tradeHistoryRes.isLoading}
        sortedTradeHistory={sortedTradeHistory}
        currencyDisplayPreference={currencyDisplayPreference}
        displayLocale={displayLocale}
        decimalPlaces={decimalPlaces}
        deleteOrderPending={deleteOrderPending}
        updateOrderPending={updateOrderPending}
        onClose={() => setTradeHistoryHolding(null)}
        onEditOrder={onEditOrder}
        onDeleteOrder={onDeleteOrder}
      />

      <EditHoldingModal
        open={isEditHoldingModalOpen}
        selectedHolding={selectedHolding}
        form={editHoldingForm}
        onFormChange={setEditHoldingForm}
        editIdentity={editIdentity}
        onEditIdentityChange={setEditIdentity}
        editingHoldingInstrumentId={editingHoldingInstrumentId}
        currencyDropdownOptions={currencyDropdownOptions}
        holdingSaveSucceeded={holdingSaveSucceeded}
        identitySaveError={identitySaveError}
        isUpdateError={updateHoldingMutation.isError}
        updateError={updateHoldingMutation.error}
        isPending={updateHoldingMutation.isPending || isSavingIdentity}
        onClose={() => {
          setIsEditHoldingModalOpen(false);
          setSelectedHolding(null);
          setHoldingSaveSucceeded(false);
          setIdentitySaveError(null);
        }}
        onSubmit={onUpdateHolding}
      />

      <Dialog
        open={!!pendingDeleteHolding}
        onOpenChange={(open) =>
          !open && !deleteHoldingMutation.isPending && setPendingDeleteHolding(null)
        }
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete holding?</DialogTitle>
            <DialogDescription>
              {pendingDeleteHolding
                ? `Delete the ${pendingDeleteHolding.symbol} holding in ${pendingDeleteHolding.account_name}? This does not delete any orders.`
                : 'This does not delete any orders.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPendingDeleteHolding(null)}
              disabled={deleteHoldingMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="text-rose-300 hover:text-rose-200"
              onClick={() => pendingDeleteHolding && deleteHoldingMutation.mutate(pendingDeleteHolding.public_id)}
              disabled={deleteHoldingMutation.isPending}
            >
              {deleteHoldingMutation.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
          {deleteHoldingMutation.isError && (
            <p className="mt-2 text-sm text-rose-400 text-right">
              {(deleteHoldingMutation.error as Error)?.message ?? 'Failed to delete holding'}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
