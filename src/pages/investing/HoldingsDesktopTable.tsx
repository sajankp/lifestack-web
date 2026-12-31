import React, { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Ellipsis, Plus } from 'lucide-react';
import { Pagination } from '../../components/Pagination';
import { SkeletonLine } from '../../components/ui/FeedbackStates';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover';
import type { Holding, Instrument, InvestingSummary } from '../../types/investing';
import { formatCurrency, toNumber } from '../../utils/numberFormat';
import { SortableHeader } from './components';
import { deriveBookValue, instrumentTypeLabel, type SortDir } from './format';
import { HOLDINGS_PAGE_SIZE } from './holdingsUtils';

interface HoldingsDesktopTableProps {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  sortedCount: number;
  isFiltered: boolean;
  pagedHoldings: Holding[];
  safeHoldingsOffset: number;
  onPageChange: (offset: number) => void;
  holdingsSortCol: string;
  holdingsSortDir: SortDir;
  onSort: (col: string, dir: SortDir) => void;
  instrumentBySymbol: Map<string, Instrument>;
  summary: InvestingSummary | undefined;
  currencyDisplayPreference: 'symbol' | 'code';
  displayLocale: string;
  decimalPlaces: number;
  isDeletePending: boolean;
  onEdit: (holding: Holding) => void;
  onShowTradeHistory: (holding: Holding) => void;
  onRequestDelete: (holding: Holding) => void;
}

const SORT_COLUMNS = [
  { col: 'symbol', label: 'Holding' },
  { col: 'account_name', label: 'Account' },
  { col: 'current_value', label: 'Current value' },
  { col: 'gain_loss', label: 'Gain / loss' },
];

const actionClass =
  'w-full rounded-md px-3 py-2 text-left hover:bg-slate-800 focus-visible:outline focus-visible:outline-cyan-400';

const HoldingActions = ({
  holding,
  onEdit,
  onShowTradeHistory,
  onRequestDelete,
  isDeletePending,
}: {
  holding: Holding;
  onEdit: (holding: Holding) => void;
  onShowTradeHistory: (holding: Holding) => void;
  onRequestDelete: (holding: Holding) => void;
  isDeletePending: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const dialogOpening = useRef(false);
  const select = (action: (holding: Holding) => void) => {
    dialogOpening.current = true;
    setOpen(false);
    action(holding);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${holding.symbol}`}
          title="Holding actions"
          data-testid={`investing-holding-actions-${holding.public_id}`}
          className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-slate-500 hover:bg-slate-800 focus-visible:outline focus-visible:outline-cyan-400"
        >
          <Ellipsis className="size-5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={`Actions for ${holding.symbol}`}
        className="w-44 rounded-xl p-1 text-sm"
        onCloseAutoFocus={(event) => {
          if (dialogOpening.current) event.preventDefault();
          dialogOpening.current = false;
        }}
      >
        <button type="button" className={actionClass} onClick={() => select(onShowTradeHistory)}>
          View details
        </button>
        <button
          type="button"
          className={actionClass}
          data-testid={`investing-edit-holding-${holding.public_id}`}
          onClick={() => select(onEdit)}
        >
          Edit holding
        </button>
        <button
          type="button"
          className={`${actionClass} text-rose-300 disabled:opacity-60`}
          disabled={isDeletePending}
          onClick={() => select(onRequestDelete)}
        >
          Delete holding
        </button>
      </PopoverContent>
    </Popover>
  );
};

export const HoldingsDesktopTable: React.FC<HoldingsDesktopTableProps> = ({
  isLoading,
  isError,
  onRetry,
  sortedCount,
  isFiltered,
  pagedHoldings,
  safeHoldingsOffset,
  onPageChange,
  holdingsSortCol,
  holdingsSortDir,
  onSort,
  instrumentBySymbol,
  summary,
  currencyDisplayPreference,
  displayLocale,
  decimalPlaces,
  isDeletePending,
  onEdit,
  onShowTradeHistory,
  onRequestDelete,
}) => (
  <div
    className="hidden min-w-0 rounded-2xl border border-slate-700/50 bg-slate-800/30 lg:block"
    data-testid="investing-desktop-holdings"
  >
    <table className="w-full table-fixed text-left text-sm text-slate-300">
      <colgroup>
        <col />
        <col className="w-[16%]" />
        <col className="w-[19%]" />
        <col className="w-[17%]" />
        <col className="w-[15%]" />
        <col className="w-16" />
      </colgroup>
      <thead className="border-b border-slate-700/50 bg-slate-800/50 text-xs uppercase text-slate-400">
        <tr>
          {SORT_COLUMNS.map(({ col, label }) => (
            <SortableHeader
              key={col}
              col={col}
              activeCol={holdingsSortCol}
              dir={holdingsSortDir}
              onSort={onSort}
              className={col === 'current_value' || col === 'gain_loss' ? 'text-right' : undefined}
            >
              {label}
            </SortableHeader>
          ))}
          <th scope="col" className="px-4 py-3">
            Compliance
          </th>
          <th scope="col">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-700/50">
        {isLoading ? (
          Array.from({ length: 5 }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: 6 }, (_, column) => (
                <td className="px-4 py-4" key={column}>
                  <SkeletonLine className="h-4 w-full max-w-24" />
                </td>
              ))}
            </tr>
          ))
        ) : isError ? (
          <tr>
            <td className="px-4 py-6 text-center text-sm text-rose-300" colSpan={6}>
              <p>Could not load holdings. Your data has not been changed.</p>
              <button type="button" className="mt-2 underline" onClick={onRetry}>
                Retry
              </button>
            </td>
          </tr>
        ) : sortedCount === 0 ? (
          <tr>
            <td className="px-4 py-6" colSpan={6}>
              <div className="flex flex-col items-center gap-3 text-center text-sm text-slate-400">
                {isFiltered ? (
                  <span>No holdings match these filters.</span>
                ) : (
                  <>
                    <span>No holdings yet.</span>
                    <Link
                      to="/portfolio/orders?order=1"
                      className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-cyan-500 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      Place your first order
                    </Link>
                  </>
                )}
              </div>
            </td>
          </tr>
        ) : (
          pagedHoldings.map((holding) => {
            const { public_id, symbol, currency, account_name, instrument_type, halal_verdict } =
              holding;
            const name = instrumentBySymbol.get(symbol)?.name?.trim() || symbol;
            const gain = toNumber(holding.gain_loss);
            const percent = toNumber(holding.gain_loss_pct);
            const unpriced = holding.price_as_of === null;
            const sign = gain > 0 ? '+' : '';
            const gainColor =
              gain > 0 ? 'text-green-400' : gain < 0 ? 'text-rose-400' : 'text-slate-400';
            const value = holding.current_value ?? deriveBookValue(holding);
            const reporting = summary?.reporting_currency?.trim().toUpperCase();
            const native = currency.trim().toUpperCase();
            const fx =
              reporting && native !== reporting
                ? toNumber(
                    summary?.fx_rates_used?.[native] ??
                      summary?.fx_rates_used?.[`${native}/${reporting}`],
                  )
                : 0;
            const money = (amount: string | number, code = currency) =>
              formatCurrency(amount, code, currencyDisplayPreference, displayLocale, decimalPlaces);
            const verdictClass =
              halal_verdict === 'halal' || halal_verdict === 'permissible'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : halal_verdict === 'non_halal'
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : 'border-slate-600 text-slate-400';
            return (
              <tr
                key={public_id}
                data-testid={`investing-holding-row-${public_id}`}
                className="hover:bg-slate-800/30"
              >
                <td data-testid={`investing-holding-symbol-${symbol}`} className="px-4 py-3">
                  <button
                    type="button"
                    data-testid={`investing-holding-trade-history-${public_id}`}
                    onClick={() => onShowTradeHistory(holding)}
                    className="block w-full rounded text-left font-medium text-slate-100 hover:text-cyan-200 focus-visible:outline focus-visible:outline-cyan-400"
                  >
                    <span className="line-clamp-2 break-words" title={name}>
                      {name}
                    </span>
                    <span className="mt-0.5 block break-words text-xs font-normal text-slate-400">
                      {name !== symbol ? `${symbol} · ` : ''}
                      {instrumentTypeLabel(instrument_type)}
                    </span>
                  </button>
                </td>
                <td className="break-words px-4 py-3">{account_name}</td>
                <td className="break-words px-4 py-3 text-right tabular-nums">
                  <span className="font-medium text-slate-100">{money(value)}</span>
                  <span className="ml-1 text-[11px] text-slate-400">
                    {currencyDisplayPreference === 'code' ? '' : native}
                  </span>
                  {fx > 0 && reporting && (
                    <span
                      data-testid={`investing-holding-converted-value-${public_id}`}
                      className="block text-xs text-slate-400"
                    >
                      ≈ {money(toNumber(value) * fx, reporting)}
                    </span>
                  )}
                  {unpriced && <span className="block text-xs text-amber-200">At cost</span>}
                </td>
                <td className="break-words px-4 py-3 text-right tabular-nums">
                  {unpriced || holding.gain_loss == null ? (
                    <span
                      className="text-slate-400"
                      title={unpriced ? 'No stored price' : 'Gain unavailable'}
                    >
                      —
                    </span>
                  ) : (
                    <span className={gainColor}>
                      <span className="block font-medium">
                        {sign}
                        {money(gain)}
                      </span>
                      {holding.gain_loss_pct != null && (
                        <span className="block text-xs">
                          {percent > 0 ? '+' : ''}
                          {percent.toFixed(2)}%
                        </span>
                      )}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block max-w-full break-words rounded-md border px-2 py-0.5 text-xs font-medium ${verdictClass}`}
                  >
                    {halal_verdict?.replaceAll('_', ' ') ?? 'Not assessed'}
                  </span>
                </td>
                <td className="px-3 py-3 text-right">
                  <HoldingActions
                    holding={holding}
                    onEdit={onEdit}
                    onShowTradeHistory={onShowTradeHistory}
                    onRequestDelete={onRequestDelete}
                    isDeletePending={isDeletePending}
                  />
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
    <Pagination
      total={sortedCount}
      limit={HOLDINGS_PAGE_SIZE}
      offset={safeHoldingsOffset}
      onPageChange={onPageChange}
    />
  </div>
);
