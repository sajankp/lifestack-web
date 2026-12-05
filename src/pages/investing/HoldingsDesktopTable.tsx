import React from 'react';
import { Link } from 'react-router';
import { ArrowDownUp, Check, Edit2, Info, Plus, Trash2, X } from 'lucide-react';
import { CurrencyBadge } from '../../components/finance/Badges';
import { Pagination } from '../../components/Pagination';
import { SkeletonLine } from '../../components/ui/FeedbackStates';
import { FormattedNumberInput } from '../../components/ui/formatted-number-input';
import type { Holding, Instrument, InvestingSummary } from '../../types/investing';
import {
  formatCurrency,
  formatQuantity,
  normalizeToReportingCurrency,
  toNumber,
} from '../../utils/numberFormat';
import { SortableHeader } from './components';
import { deriveBookValue, instrumentTypeLabel, type SortDir } from './format';
import { HOLDINGS_PAGE_SIZE } from './holdingsUtils';

interface HoldingsDesktopTableProps {
  isLoading: boolean;
  sortedCount: number;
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
  editingPriceHoldingId: string | null;
  editPriceValue: string;
  onEditPriceValueChange: (val: string) => void;
  onStartEditPrice: (holding: Holding) => void;
  onSavePrice: (holding: Holding) => void;
  onCancelEditPrice: () => void;
  isSubmitPricePending: boolean;
  isDeletePending: boolean;
  totalBookCost: { amount: number; currency: string } | null;
  totalCurrentValue: { amount: number; currency: string } | null;
  onEdit: (holding: Holding) => void;
  onShowTradeHistory: (holding: Holding) => void;
  onRequestDelete: (holding: Holding) => void;
}

const SORT_COLUMNS: Array<{ col: string; label: string }> = [
  { col: 'symbol', label: 'Symbol' },
  { col: 'instrument_type', label: 'Asset Type' },
  { col: 'account_name', label: 'Account' },
  { col: 'currency', label: 'Currency' },
  { col: 'quantity', label: 'Qty' },
  { col: 'avg_cost', label: 'Avg Cost' },
  { col: 'book_value', label: 'Book Value' },
  { col: 'current_price', label: 'Unit Price' },
  { col: 'current_value', label: 'Current Value' },
  { col: 'gain_loss', label: 'Gain / Loss' },
];

export const HoldingsDesktopTable: React.FC<HoldingsDesktopTableProps> = ({
  isLoading,
  sortedCount,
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
  editingPriceHoldingId,
  editPriceValue,
  onEditPriceValueChange,
  onStartEditPrice,
  onSavePrice,
  onCancelEditPrice,
  isSubmitPricePending,
  isDeletePending,
  totalBookCost,
  totalCurrentValue,
  onEdit,
  onShowTradeHistory,
  onRequestDelete,
}) => (
  <div className="hidden overflow-x-auto rounded-2xl border border-slate-700/50 bg-slate-800/30 lg:block">
    <table className="w-full text-left text-sm text-slate-300 min-w-[1000px]">
      <thead className="border-b border-slate-700/50 bg-slate-800/50 text-xs uppercase text-slate-400">
        <tr>
          {SORT_COLUMNS.map((c) => (
            <SortableHeader
              key={c.col}
              col={c.col}
              activeCol={holdingsSortCol}
              dir={holdingsSortDir}
              onSort={onSort}
            >
              {c.label}
            </SortableHeader>
          ))}
          <th className="px-4 py-3">Halal</th>
          <th className="px-4 py-3">Theme Tags</th>
          <th className="px-4 py-3 text-right">Action</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-700/50">
        {isLoading ? (
          [...Array(5)].map((_, i) => (
            <tr key={i} className="animate-pulse">
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-20" />
              </td>
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-16" />
              </td>
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-24" />
              </td>
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-12" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-14 ml-auto" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-16 ml-auto" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-20 ml-auto" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-16 ml-auto" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-20 ml-auto" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-16 ml-auto" />
              </td>
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-20" />
              </td>
              <td className="px-4 py-3.5">
                <SkeletonLine className="h-4 w-24" />
              </td>
              <td className="px-4 py-3.5 text-right">
                <SkeletonLine className="h-4 w-8 ml-auto" />
              </td>
            </tr>
          ))
        ) : sortedCount === 0 ? (
          <tr>
            <td className="px-4 py-6" colSpan={13}>
              <div className="flex flex-col items-center gap-3 text-center text-sm text-slate-400">
                <span>No holdings yet.</span>
                <Link
                  to="/portfolio/orders?order=1"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-cyan-500 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Place your first order
                </Link>
              </div>
            </td>
          </tr>
        ) : (
          pagedHoldings.map((h) => {
            const gainLoss = toNumber(h.gain_loss ?? 0);
            const gainLossPct = toNumber(h.gain_loss_pct ?? 0);
            const isPositive = gainLoss > 0;
            const isNegative = gainLoss < 0;
            const colorClass = isPositive
              ? 'text-green-400'
              : isNegative
                ? 'text-red-400'
                : 'text-slate-400';
            const sign = isPositive ? '+' : '';
            const isMF = h.instrument_type === 'mutual_fund';
            const matchedInstrument = isMF ? instrumentBySymbol.get(h.symbol) : undefined;
            const displayName = matchedInstrument?.name ?? h.symbol;
            return (
              <tr key={h.public_id} data-testid={`investing-holding-row-${h.public_id}`}>
                <td
                  data-testid={`investing-holding-symbol-${h.symbol}`}
                  className="px-4 py-3 font-medium text-white"
                >
                  {isMF ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span>{displayName}</span>
                      <span className="group relative inline-flex">
                        <Info className="h-3.5 w-3.5 text-slate-500 hover:text-slate-300 cursor-default" />
                        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden w-max max-w-[200px] -translate-x-1/2 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-normal text-slate-300 shadow-xl group-hover:block">
                          {h.symbol}
                        </span>
                      </span>
                    </span>
                  ) : (
                    h.symbol
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded border border-slate-600/70 px-2 py-0.5 text-xs text-slate-200">
                    {instrumentTypeLabel(h.instrument_type)}
                  </span>
                </td>
                <td className="px-4 py-3">{h.account_name}</td>
                <td className="px-4 py-3">
                  <CurrencyBadge code={h.currency} />
                </td>
                <td className="px-4 py-3">{formatQuantity(h.quantity, 8, displayLocale)}</td>
                <td className="px-4 py-3">
                  {formatCurrency(
                    h.avg_cost,
                    h.currency,
                    currencyDisplayPreference,
                    displayLocale,
                    decimalPlaces,
                  )}
                </td>
                <td className="px-4 py-3">
                  <div>
                    <span>
                      {formatCurrency(
                        deriveBookValue(h),
                        h.currency,
                        currencyDisplayPreference,
                        displayLocale,
                        decimalPlaces,
                      )}
                    </span>
                    {summary?.reporting_currency &&
                      (h.currency ?? '').trim().toUpperCase() !==
                        summary.reporting_currency.trim().toUpperCase() && (
                        <span
                          data-testid={`investing-holding-converted-book-value-${h.public_id}`}
                          className="block font-mono text-[11px] text-slate-400 font-normal"
                        >
                          ≈{' '}
                          {formatCurrency(
                            normalizeToReportingCurrency(
                              deriveBookValue(h),
                              h.currency,
                              summary.reporting_currency,
                              summary.fx_rates_used,
                            ),
                            summary.reporting_currency,
                            currencyDisplayPreference,
                            displayLocale,
                            decimalPlaces,
                          )}
                        </span>
                      )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {editingPriceHoldingId === h.public_id ? (
                    <div className="flex items-center gap-1.5">
                      <FormattedNumberInput
                        data-testid={`investing-price-input-${h.public_id}`}
                        step="0.01"
                        className="w-20 rounded border border-slate-600 bg-slate-900 px-1.5 py-0.5 text-xs text-white"
                        value={editPriceValue}
                        onChange={(e) => onEditPriceValueChange(e.target.value)}
                        autoFocus
                      />
                      <button
                        aria-label="Save price"
                        data-testid={`investing-save-price-${h.public_id}`}
                        onClick={() => onSavePrice(h)}
                        disabled={isSubmitPricePending}
                        className="text-green-400 hover:text-green-300 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        aria-label="Cancel price edit"
                        onClick={onCancelEditPrice}
                        className="text-red-400 hover:text-red-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 group">
                      <span>
                        {formatCurrency(
                          h.current_price ?? h.avg_cost,
                          h.currency,
                          currencyDisplayPreference,
                          displayLocale,
                          decimalPlaces,
                        )}
                      </span>
                      <button
                        data-testid={`investing-edit-price-${h.public_id}`}
                        onClick={() => onStartEditPrice(h)}
                        className="text-slate-500 hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Override current price"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div>
                    <span>
                      {formatCurrency(
                        h.current_value ?? deriveBookValue(h),
                        h.currency,
                        currencyDisplayPreference,
                        displayLocale,
                        decimalPlaces,
                      )}
                    </span>
                    {summary?.reporting_currency &&
                      (h.currency ?? '').trim().toUpperCase() !==
                        summary.reporting_currency.trim().toUpperCase() && (
                        <span
                          data-testid={`investing-holding-converted-value-${h.public_id}`}
                          className="block font-mono text-[11px] text-slate-400 font-normal"
                        >
                          ≈{' '}
                          {formatCurrency(
                            normalizeToReportingCurrency(
                              h.current_value ?? deriveBookValue(h),
                              h.currency,
                              summary.reporting_currency,
                              summary.fx_rates_used,
                            ),
                            summary.reporting_currency,
                            currencyDisplayPreference,
                            displayLocale,
                            decimalPlaces,
                          )}
                        </span>
                      )}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">
                  <span className={colorClass}>
                    {sign}
                    {formatCurrency(
                      gainLoss,
                      h.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}{' '}
                    ({sign}
                    {gainLossPct.toFixed(2)}%)
                  </span>
                </td>
                <td className="px-4 py-3">
                  {(() => {
                    const v = h.halal_verdict;
                    if (!v) return <span className="text-slate-400 text-xs">—</span>;
                    const isOk = v === 'halal' || v === 'permissible';
                    return (
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
                          isOk
                            ? 'border-green-500/50 bg-green-500/10 text-green-400'
                            : v === 'non_halal'
                              ? 'border-rose-500/50 bg-rose-500/10 text-rose-400'
                              : 'border-slate-600/50 bg-slate-900/50 text-slate-400'
                        }`}
                      >
                        {v.replace('_', ' ')}
                      </span>
                    );
                  })()}
                </td>
                <td className="px-4 py-3">
                  {(h.theme_tags ?? []).length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {(h.theme_tags ?? []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-slate-600/50 bg-slate-800 px-2 py-0.5 text-xs text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400 text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      data-testid={`investing-edit-holding-${h.public_id}`}
                      onClick={() => onEdit(h)}
                      className="rounded-lg border border-slate-600/70 p-2 text-slate-200 hover:bg-slate-700/60"
                      title="Edit holding"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      data-testid={`investing-holding-trade-history-${h.public_id}`}
                      onClick={() => onShowTradeHistory(h)}
                      className="rounded-lg border border-slate-600/70 p-2 text-slate-300 hover:bg-slate-700/60"
                      title="Trade History"
                    >
                      <ArrowDownUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isDeletePending}
                      onClick={() => onRequestDelete(h)}
                      className="rounded-lg border border-rose-500/40 p-2 text-rose-300 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                      title="Delete holding"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
      {sortedCount > 0 ? (
        <tfoot>
          <tr className="border-t border-slate-700/50 bg-slate-900/40">
            <td className="px-4 py-3 text-slate-400 font-semibold" colSpan={8}>
              Total Cost & Value
            </td>
            <td className="px-4 py-3 font-semibold text-white">
              {totalBookCost != null
                ? formatCurrency(
                    totalBookCost.amount,
                    totalBookCost.currency,
                    currencyDisplayPreference,
                    displayLocale,
                    decimalPlaces,
                  )
                : 'N/A (multi-currency)'}
            </td>
            <td />
            <td className="px-4 py-3 font-semibold text-white">
              {totalCurrentValue != null
                ? formatCurrency(
                    totalCurrentValue.amount,
                    totalCurrentValue.currency,
                    currencyDisplayPreference,
                    displayLocale,
                    decimalPlaces,
                  )
                : 'N/A (multi-currency)'}
            </td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      ) : null}
    </table>
    <Pagination
      total={sortedCount}
      limit={HOLDINGS_PAGE_SIZE}
      offset={safeHoldingsOffset}
      onPageChange={onPageChange}
    />
  </div>
);
