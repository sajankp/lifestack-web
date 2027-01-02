import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRightLeft,
  Building2,
  CreditCard,
  Edit2,
  LineChart,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button } from '../ui/button';
import { formatCurrency } from '../../utils/numberFormat';
import { formatDate } from '../../utils/dateFormat';
import { useDisplayProfile } from '../../hooks/useDisplayProfile';
import { useEffectiveTimezone } from '../../hooks/useEffectiveTimezone';
import { financeService } from '../../services/finance';
import { queryKeys } from '../../lib/queryKeys';
import { dailyClosingEntryIds } from '../../pages/spending/dailyClosing';
import type { Account, ActivityFeedItem } from '../../types/finance';

interface AccountDetailViewProps {
  account: Account;
  currentBalance: number;
  activityItems: ActivityFeedItem[];
  total?: number;
  limit?: number;
  offset?: number;
  onPageChange?: (offset: number) => void;
  onBack: () => void;
  onOpenTransfer: (fromAccountId?: string) => void;
  onOpenAddTransaction?: () => void;
  onOpenDividend?: (brokerageAccountId?: string) => void;
  onOpenOrder?: (brokerageAccountId?: string) => void;
  onEditItem?: (item: ActivityFeedItem) => void;
  onDeleteItem?: (item: ActivityFeedItem) => void;
  isDeletePending?: boolean;
}

const ACCOUNT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  bank: Building2,
  brokerage: LineChart,
  card: CreditCard,
  cash: Wallet,
};

export const AccountDetailView: React.FC<AccountDetailViewProps> = ({
  account,
  currentBalance,
  activityItems,
  total = 0,
  limit = 50,
  offset = 0,
  onPageChange,
  onBack,
  onOpenTransfer,
  onOpenAddTransaction,
  onOpenDividend,
  onOpenOrder,
  onEditItem,
  onDeleteItem,
  isDeletePending = false,
}) => {
  const displayProfile = useDisplayProfile();
  const effectiveTimezone = useEffectiveTimezone();

  const isBrokerage = account.account_type === 'brokerage';
  const [showReconciliation, setShowReconciliation] = useState(false);
  const reconciliation = useQuery({
    queryKey: ['finance', 'accounts', account.public_id, 'reconciliation'],
    queryFn: () => financeService.getAccountReconciliation(account.public_id),
    enabled: showReconciliation,
    staleTime: 0,
  });
  const comparison = reconciliation.data;
  const formatComparison = (value: string) =>
    formatCurrency(
      value,
      comparison?.currency_code || account.default_currency_code,
      displayProfile.currencyDisplay,
      displayProfile.locale,
      displayProfile.decimalPlaces,
    );

  // Fetch preceding events for running balance continuity across pages
  const precedingEventsRes = useQuery({
    queryKey: queryKeys.finance.activityFeed(account.public_id, 'preceding', offset),
    queryFn: () =>
      financeService.getActivityFeed({
        account_id: account.public_id,
        limit: offset,
        offset: 0,
      }),
    enabled: !!account.public_id && offset > 0,
  });

  // Compute period metrics & running balances
  const { itemsWithRunningBalance, totalInflow, totalOutflow } = useMemo(() => {
    let inflowSum = 0;
    let outflowSum = 0;

    // Filter items belonging to this account
    const accountEvents = activityItems.filter((item) => item.account_id === account.public_id);

    // Compute net preceding delta from transactions before current page offset
    let precedingDelta = 0;
    if (offset > 0 && precedingEventsRes.data?.items) {
      for (const item of precedingEventsRes.data.items) {
        if (item.account_id === account.public_id) {
          const isPositive = item.amount.startsWith('+');
          const numAmt = Math.abs(parseFloat(item.amount.replace('+', '')) || 0);
          if (isPositive) {
            precedingDelta += numAmt;
          } else {
            precedingDelta -= numAmt;
          }
        }
      }
    }

    // Step backwards from current balance adjusted by preceding delta
    let running = currentBalance - precedingDelta;
    const withBalances: Array<
      ActivityFeedItem & { numAmount: number; isPositive: boolean; runningBalance: number }
    > = [];

    for (const item of accountEvents) {
      const isPositive = item.amount.startsWith('+');
      const numAmt = Math.abs(parseFloat(item.amount.replace('+', '')) || 0);

      if (isPositive) {
        inflowSum += numAmt;
      } else {
        outflowSum += numAmt;
      }

      const rowBalance = running;
      // Step backwards for previous row
      if (isPositive) {
        running -= numAmt;
      } else {
        running += numAmt;
      }

      withBalances.push({
        ...item,
        numAmount: numAmt,
        isPositive,
        runningBalance: rowBalance,
      });
    }

    return {
      itemsWithRunningBalance: withBalances,
      totalInflow: inflowSum,
      totalOutflow: outflowSum,
    };
  }, [activityItems, account.public_id, currentBalance, offset, precedingEventsRes.data]);

  // Daily-closing highlight (spec-011): the chronologically latest entry of
  // each calendar day is that day's closing balance, so the user can match
  // daily closing balances against a statement without doing the arithmetic.
  //
  // The feed is newest-first and paginated. A page that starts in the middle
  // of a day must NOT highlight its first row -- that row is not the day's
  // close. So the first row of a page counts as a closing entry only when the
  // entry immediately preceding it (newer, on an earlier page) falls on a
  // different calendar day.
  const dailyClosingIds = useMemo(() => {
    const accountEvents = activityItems.filter((item) => item.account_id === account.public_id);
    // The newest entry from the previous page, used only for the
    // page-boundary comparison.
    const precedingNewer = precedingEventsRes.data?.items?.find(
      (item) => item.account_id === account.public_id,
    );
    return dailyClosingEntryIds(
      accountEvents.map((item) => ({ public_id: item.id, occurred_at: item.date })),
      precedingNewer
        ? { public_id: precedingNewer.id, occurred_at: precedingNewer.date }
        : undefined,
      effectiveTimezone,
    );
  }, [activityItems, account.public_id, precedingEventsRes.data, effectiveTimezone]);

  const Icon = ACCOUNT_ICONS[account.account_type] ?? Wallet;

  return (
    <div className="space-y-6">
      {/* Top Navigation & Account Header Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={onBack}
              aria-label="Back to activity stream"
              title="Back to activity stream"
              data-testid="account-detail-back"
              className="h-9 w-9 p-0 border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="rounded-xl bg-slate-800 p-2.5 text-cyan-400 border border-slate-700">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">{account.name}</h2>
                <span className="rounded bg-slate-700 px-2 py-0.5 text-xs font-mono font-medium text-slate-300 uppercase">
                  {account.default_currency_code}
                </span>
                <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {account.account_type}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {isBrokerage
                  ? 'Snapshot-reconciled brokerage cash account'
                  : 'Ledger-tracked spending and liquid account'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenTransfer(account.public_id)}
              className="h-9 gap-1.5 border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-cyan-400" />
              Transfer Money
            </Button>

            {isBrokerage ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenDividend?.(account.public_id)}
                  className="h-9 gap-1.5 border border-slate-700 bg-slate-800/80 text-xs font-medium text-emerald-300 hover:bg-slate-700"
                >
                  <TrendingUp className="h-3.5 w-3.5" />+ Dividend
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenOrder?.(account.public_id)}
                  className="h-9 gap-1.5 border border-slate-700 bg-slate-800/80 text-xs font-medium text-violet-300 hover:bg-slate-700"
                >
                  <LineChart className="h-3.5 w-3.5" />+ Trade
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenAddTransaction}
                className="h-9 gap-1.5 border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                Add Transaction
              </Button>
            )}
          </div>
        </div>

        {/* 3 Metric Summary Badges */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-3.5">
            <span className="text-xs font-medium text-slate-400">Current Balance</span>
            <span className="mt-1 block font-mono text-xl font-bold text-slate-100">
              {formatCurrency(
                currentBalance,
                account.default_currency_code,
                displayProfile.currencyDisplay,
                displayProfile.locale,
                displayProfile.decimalPlaces,
              )}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-950/40 bg-emerald-950/20 p-3.5 border-emerald-500/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-emerald-300">Total Inflows</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </div>
            <span className="mt-1 block font-mono text-xl font-bold text-emerald-400">
              +
              {formatCurrency(
                totalInflow,
                account.default_currency_code,
                displayProfile.currencyDisplay,
                displayProfile.locale,
                displayProfile.decimalPlaces,
              )}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Total Outflows</span>
              <TrendingDown className="h-4 w-4 text-rose-400" />
            </div>
            <span className="mt-1 block font-mono text-xl font-bold text-slate-300">
              -
              {formatCurrency(
                totalOutflow,
                account.default_currency_code,
                displayProfile.currencyDisplay,
                displayProfile.locale,
                displayProfile.decimalPlaces,
              )}
            </span>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-300">
        <button
          type="button"
          aria-expanded={showReconciliation}
          onClick={() => setShowReconciliation((open) => !open)}
          className="font-medium text-cyan-300 hover:underline"
        >
          Why this balance?
        </button>
        {showReconciliation &&
          (reconciliation.isPending ? (
            <p className="mt-2">Loading ledger comparison…</p>
          ) : reconciliation.isError ? (
            <p className="mt-2" role="alert">
              Could not load the comparison.{' '}
              <button
                type="button"
                className="underline"
                onClick={() => void reconciliation.refetch()}
              >
                Retry
              </button>
            </p>
          ) : comparison ? (
            <div className="mt-3 space-y-2">
              <p>Projected ledger balance: {formatComparison(comparison.projected_balance)}</p>
              {comparison.snapshot_balance == null ? (
                <p>Computed directly from this account's initial balance and recorded activity.</p>
              ) : (
                <>
                  <p>
                    Cash snapshot: {formatComparison(comparison.snapshot_balance)}
                    {comparison.snapshot_as_of ? ` (${formatDate(comparison.snapshot_as_of)})` : ''}
                  </p>
                  {comparison.discrepancy != null && (
                    <p>Ledger minus snapshot: {formatComparison(comparison.discrepancy)}</p>
                  )}
                  <p className="text-slate-400">
                    A timing difference can create a gap. Check the snapshot date before changing
                    entries.
                  </p>
                </>
              )}
              <p className="text-xs text-slate-400">
                {comparison.transaction_count} transactions · {comparison.transfer_count} transfers
                · {comparison.order_count} trades
              </p>
            </div>
          ) : null)}
      </section>

      {/* Account Activity Table with Running Balance */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-sm backdrop-blur overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Account Ledger & History</h3>
            <p className="text-xs text-slate-400">
              Chronological activity with running balance verification
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {total > limit
              ? `Showing ${offset + 1}-${Math.min(offset + limit, total)} of ${total} entries`
              : `${itemsWithRunningBalance.length} ${
                  itemsWithRunningBalance.length === 1 ? 'entry' : 'entries'
                }`}
          </span>
        </div>

        {itemsWithRunningBalance.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No activity found for this account yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/90 text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                  <th className="px-4 py-3 font-medium text-right">Running Balance</th>
                  {(onEditItem || onDeleteItem) && (
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {itemsWithRunningBalance.map((item) => {
                  const isDailyClosing = dailyClosingIds.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      data-daily-close={isDailyClosing ? 'true' : undefined}
                      data-entry-id={item.id}
                      className={`transition-colors ${
                        isDailyClosing
                          ? 'bg-teal-950/30 ring-1 ring-inset ring-teal-500/20 hover:bg-teal-950/40'
                          : 'hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-slate-300 font-mono text-[11px]">
                        {formatDate(item.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                          {item.event_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200">
                        <div className="font-medium">{item.description}</div>
                        {item.counterpart_account_name && (
                          <div className="text-[11px] text-slate-400">
                            Counterpart: {item.counterpart_account_name}
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-medium whitespace-nowrap ${
                          item.isPositive ? 'text-emerald-400' : 'text-slate-200'
                        }`}
                      >
                        {item.isPositive ? '+' : '-'}
                        {formatCurrency(
                          item.numAmount,
                          item.currency,
                          displayProfile.currencyDisplay,
                          displayProfile.locale,
                          displayProfile.decimalPlaces,
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-bold whitespace-nowrap ${
                          isDailyClosing
                            ? 'text-teal-200 bg-teal-500/10'
                            : 'text-slate-100 bg-slate-800/10'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {formatCurrency(
                            item.runningBalance,
                            account.default_currency_code,
                            displayProfile.currencyDisplay,
                            displayProfile.locale,
                            displayProfile.decimalPlaces,
                          )}
                          {isDailyClosing && (
                            <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-200 whitespace-nowrap">
                              Daily close
                            </span>
                          )}
                        </span>
                      </td>
                      {(onEditItem || onDeleteItem) && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {item.event_type === 'spend' && onEditItem && (
                              <button
                                type="button"
                                onClick={() => onEditItem(item)}
                                disabled={isDeletePending}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-300 transition-colors disabled:opacity-50"
                                title="Edit transaction"
                                aria-label="Edit transaction"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {(item.event_type === 'spend' || item.event_type === 'transfer') &&
                              onDeleteItem && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteItem(item)}
                                  disabled={isDeletePending}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors disabled:opacity-50"
                                  title={
                                    item.event_type === 'transfer'
                                      ? 'Delete transfer'
                                      : 'Delete transaction'
                                  }
                                  aria-label={
                                    item.event_type === 'transfer'
                                      ? 'Delete transfer'
                                      : 'Delete transaction'
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {total > limit && onPageChange && (
          <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-400">
            <span data-testid="account-detail-pagination-summary">
              Showing {Math.min(offset + 1, total)} - {Math.min(offset + limit, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={offset === 0}
                onClick={() => onPageChange(Math.max(0, offset - limit))}
                className="h-7 text-xs border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                data-testid="account-detail-prev-btn"
              >
                Previous
              </Button>
              <span>
                Page {Math.floor(offset / limit) + 1} of {Math.max(1, Math.ceil(total / limit))}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={offset + limit >= total}
                onClick={() => onPageChange(offset + limit)}
                className="h-7 text-xs border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                data-testid="account-detail-next-btn"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
