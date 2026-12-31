import React from 'react';
import { Link } from 'react-router';
import { ArrowDown, ArrowDownUp, ArrowUp, Edit2, Plus, Trash2 } from 'lucide-react';
import { DropdownSelect } from '../../components/DropdownSelect';
import { CurrencyBadge } from '../../components/finance/Badges';
import { SkeletonList } from '../../components/ui/FeedbackStates';
import type { Holding, Instrument, InvestingSummary } from '../../types/investing';
import {
  formatCurrency,
  formatQuantity,
  normalizeToReportingCurrency,
  toNumber,
} from '../../utils/numberFormat';
import { deriveBookValue, instrumentTypeLabel, type SortDir } from './format';
import { HOLDINGS_SORT_OPTIONS } from './holdingsUtils';

interface HoldingsMobileListProps {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  sortedCount: number;
  isFiltered: boolean;
  pagedHoldings: Holding[];
  holdingsSortCol: string;
  holdingsSortDir: SortDir;
  onSortColChange: (col: string) => void;
  onToggleSortDir: () => void;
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

export const HoldingsMobileList: React.FC<HoldingsMobileListProps> = ({
  isLoading,
  isError,
  onRetry,
  sortedCount,
  isFiltered,
  pagedHoldings,
  holdingsSortCol,
  holdingsSortDir,
  onSortColChange,
  onToggleSortDir,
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
  <div className="space-y-3 lg:hidden">
    {isLoading ? (
      <SkeletonList rows={3} />
    ) : isError ? (
      <div
        role="alert"
        className="rounded-2xl border border-rose-800/60 bg-rose-950/30 p-4 text-center text-sm text-rose-200"
      >
        <p>Could not load holdings. Your data has not been changed.</p>
        <button type="button" className="mt-2 underline" onClick={onRetry}>
          Retry
        </button>
      </div>
    ) : sortedCount === 0 ? (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/30 p-6 text-center text-sm text-slate-400">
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
    ) : (
      <>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <p className="mb-1 text-xs text-slate-400">Sort by</p>
            <DropdownSelect
              testId="investing-holdings-sort-mobile"
              value={holdingsSortCol}
              options={HOLDINGS_SORT_OPTIONS}
              onChange={onSortColChange}
              placeholder="Sort by"
            />
          </div>
          <button
            type="button"
            data-testid="investing-holdings-sort-dir-mobile"
            onClick={onToggleSortDir}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-800/60 px-3 text-sm text-slate-200 hover:bg-slate-700/60"
            title={holdingsSortDir === 'asc' ? 'Ascending' : 'Descending'}
          >
            {holdingsSortDir === 'asc' ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowDown className="h-4 w-4" />
            )}
            {holdingsSortDir === 'asc' ? 'Asc' : 'Desc'}
          </button>
        </div>
        {pagedHoldings.map((h) => {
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
            <div
              key={h.public_id}
              className="rounded-2xl border border-slate-700/50 bg-slate-800/30 p-4"
              data-testid={`investing-holding-symbol-${h.symbol}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{displayName}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex rounded border border-slate-600/70 px-2 py-0.5 text-[11px] text-slate-200">
                      {instrumentTypeLabel(h.instrument_type)}
                    </span>
                    <CurrencyBadge code={h.currency} />
                    <span className="text-[11px] text-slate-500">{h.account_name}</span>
                  </div>
                  {((h.theme_tags ?? []).length > 0 || h.halal_verdict) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {h.halal_verdict && (
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-medium capitalize ${
                            h.halal_verdict === 'halal' || h.halal_verdict === 'permissible'
                              ? 'border-green-500/50 bg-green-500/10 text-green-400'
                              : h.halal_verdict === 'non_halal'
                                ? 'border-rose-500/50 bg-rose-500/10 text-rose-400'
                                : 'border-slate-600/50 bg-slate-900/50 text-slate-400'
                          }`}
                        >
                          {h.halal_verdict.replace('_', ' ')}
                        </span>
                      )}
                      {(h.theme_tags ?? []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-slate-600/50 bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold text-white">
                    {formatCurrency(
                      h.current_value ?? deriveBookValue(h),
                      h.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                  </p>
                  {summary?.reporting_currency &&
                    (h.currency ?? '').trim().toUpperCase() !==
                      summary.reporting_currency.trim().toUpperCase() && (
                      <p
                        data-testid={`investing-holding-converted-value-mobile-${h.public_id}`}
                        className="font-mono text-[11px] text-slate-400 font-normal"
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
                      </p>
                    )}
                  <p className={`text-xs font-medium ${colorClass}`}>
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
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-700/40 pt-3 text-xs">
                <div>
                  <span className="block text-slate-500">Qty</span>
                  <span className="text-slate-200">
                    {formatQuantity(h.quantity, 8, displayLocale)}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Avg cost</span>
                  <span className="text-slate-200">
                    {formatCurrency(
                      h.avg_cost,
                      h.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Price</span>
                  <span className="text-slate-200">
                    {formatCurrency(
                      h.current_price ?? h.avg_cost,
                      h.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  data-testid={`investing-edit-holding-m-${h.public_id}`}
                  disabled={isDeletePending}
                  onClick={() => onEdit(h)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/70 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700/60 disabled:opacity-60"
                >
                  <Edit2 className="h-4 w-4" /> Edit
                </button>
                <button
                  type="button"
                  data-testid={`investing-holding-trade-history-m-${h.public_id}`}
                  disabled={isDeletePending}
                  onClick={() => onShowTradeHistory(h)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/70 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-700/60 disabled:opacity-60"
                >
                  <ArrowDownUp className="h-4 w-4" /> History
                </button>
                <button
                  type="button"
                  disabled={isDeletePending}
                  onClick={() => onRequestDelete(h)}
                  className="inline-flex items-center rounded-lg border border-rose-500/40 p-2 text-rose-300 hover:bg-rose-500/10 disabled:opacity-60"
                  title="Delete holding"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </>
    )}
  </div>
);
