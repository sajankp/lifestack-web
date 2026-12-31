import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { SkeletonLine } from '../../components/ui/FeedbackStates';
import type { InvestingOrder } from '../../services/investing';
import type { Holding } from '../../types/investing';
import { formatDate } from '../../utils/dateFormat';
import { formatCurrency, formatQuantity, toNumber } from '../../utils/numberFormat';
import { deriveBookValue } from './format';

interface TradeHistoryModalProps {
  holding: Holding | null;
  isLoading: boolean;
  sortedTradeHistory: InvestingOrder[];
  currencyDisplayPreference: 'symbol' | 'code';
  displayLocale: string;
  decimalPlaces: number;
  deleteOrderPending: boolean;
  updateOrderPending: boolean;
  onClose: () => void;
  onEditOrder: (order: InvestingOrder) => void;
  onDeleteOrder: (order: InvestingOrder) => void;
}

export const TradeHistoryModal: React.FC<TradeHistoryModalProps> = ({
  holding,
  isLoading,
  sortedTradeHistory,
  currencyDisplayPreference,
  displayLocale,
  decimalPlaces,
  deleteOrderPending,
  updateOrderPending,
  onClose,
  onEditOrder,
  onDeleteOrder,
}) => (
  <Dialog open={!!holding} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
      {holding && (
        <>
          <DialogHeader className="mb-5">
            <DialogTitle>
              Trade History — {holding.symbol} ({holding.account_name})
            </DialogTitle>
          </DialogHeader>
          <dl
            className="mb-4 grid gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm text-slate-200 sm:grid-cols-3"
            aria-label="Holding evidence"
          >
            <div>
              <dt className="text-xs text-slate-400">Quantity</dt>
              <dd>{formatQuantity(holding.quantity, 8, displayLocale)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Book value</dt>
              <dd>
                {formatCurrency(
                  deriveBookValue(holding),
                  holding.currency,
                  currencyDisplayPreference,
                  displayLocale,
                  decimalPlaces,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Stored unit price</dt>
              <dd>
                {holding.current_price == null || !holding.price_as_of
                  ? '—'
                  : formatCurrency(
                      holding.current_price,
                      holding.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Average cost</dt>
              <dd>
                {formatCurrency(
                  holding.avg_cost,
                  holding.currency,
                  currencyDisplayPreference,
                  displayLocale,
                  decimalPlaces,
                )}{' '}
                per unit
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Valuation source</dt>
              <dd>
                {holding.price_as_of
                  ? `${holding.price_source ?? 'Stored price'} · ${formatDate(holding.price_as_of)}`
                  : holding.price_as_of === null
                    ? 'No stored price · valued at cost'
                    : 'Price provenance unavailable'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Compliance</dt>
              <dd>
                {holding.halal_verdict
                  ? holding.halal_verdict.replaceAll('_', ' ')
                  : 'Not assessed'}
              </dd>
            </div>
            {holding.theme_tags.length > 0 && (
              <div className="sm:col-span-3">
                <dt className="text-xs text-slate-400">Holding themes</dt>
                <dd>{holding.theme_tags.join(', ')}</dd>
              </div>
            )}
          </dl>
          <div className="max-h-[60vh] overflow-y-auto overflow-x-auto rounded-xl border border-slate-700/50">
            <table data-testid="investing-trade-history-table" className="w-full text-sm">
              <thead className="border-b border-slate-700/50 bg-slate-800/40">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Type
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Qty
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Price
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Net
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Realized G/L
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {isLoading ? (
                  [...Array(3)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3">
                        <SkeletonLine className="h-3.5 w-20" />
                      </td>
                      <td className="px-4 py-3">
                        <SkeletonLine className="h-3.5 w-14" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SkeletonLine className="h-3.5 w-12 ml-auto" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SkeletonLine className="h-3.5 w-16 ml-auto" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SkeletonLine className="h-3.5 w-14 ml-auto" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SkeletonLine className="h-3.5 w-16 ml-auto" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SkeletonLine className="h-3.5 w-8 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : sortedTradeHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No trades found.
                    </td>
                  </tr>
                ) : (
                  sortedTradeHistory.map((o) => {
                    const isBuy = o.order_type === 'buy';
                    return (
                      <tr
                        key={o.public_id}
                        data-testid={`investing-trade-history-row-${o.public_id}`}
                        className="bg-slate-900/20 hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                          {formatDate(o.occurred_at, { fallback: 'N/A' })}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                              isBuy
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {isBuy ? 'BUY' : 'SELL'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {formatQuantity(o.quantity, 8, displayLocale)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {formatCurrency(
                            toNumber(o.price_per_unit),
                            o.currency,
                            currencyDisplayPreference,
                            displayLocale,
                            decimalPlaces,
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-white">
                          {formatCurrency(
                            toNumber(o.net_amount),
                            o.currency,
                            currencyDisplayPreference,
                            displayLocale,
                            decimalPlaces,
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {o.realized_gain_loss != null ? (
                            <span
                              className={
                                toNumber(o.realized_gain_loss) >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                              }
                            >
                              {formatCurrency(
                                toNumber(o.realized_gain_loss),
                                o.currency,
                                currencyDisplayPreference,
                                displayLocale,
                                decimalPlaces,
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              data-testid={`investing-trade-history-edit-${o.public_id}`}
                              disabled={deleteOrderPending || updateOrderPending}
                              onClick={() => onEditOrder(o)}
                              className="rounded-lg border border-slate-600/70 p-2 text-slate-200 hover:bg-slate-700/60 disabled:cursor-not-allowed disabled:opacity-60"
                              title="Edit order"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              data-testid={`investing-trade-history-delete-${o.public_id}`}
                              disabled={deleteOrderPending || updateOrderPending}
                              onClick={() => onDeleteOrder(o)}
                              className="rounded-lg border border-rose-500/40 p-2 text-rose-300 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                              title="Delete order"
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
            </table>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
);
