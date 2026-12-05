import React from 'react';
import { CurrencyBadge } from '../../components/finance/Badges';
import { formatCurrency } from '../../utils/numberFormat';
import type { AccountBreakdownRow } from './holdingsUtils';

interface AccountBreakdownGridProps {
  rows: AccountBreakdownRow[];
  currencyDisplayPreference: 'symbol' | 'code';
  displayLocale: string;
  decimalPlaces: number;
}

export const AccountBreakdownGrid: React.FC<AccountBreakdownGridProps> = ({
  rows,
  currencyDisplayPreference,
  displayLocale,
  decimalPlaces,
}) => {
  if (rows.length === 0) return null;
  return (
    <div className="space-y-3" data-testid="investing-account-breakdown">
      <h3 className="font-semibold text-white text-base">By account</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const pl = row.marketValue - row.invested;
          const plPct = row.invested !== 0 ? (pl / row.invested) * 100 : null;
          const positive = pl >= 0;
          return (
            <div
              key={`${row.accountId}-${row.currency}`}
              data-testid={`investing-account-breakdown-row-${row.accountId}`}
              className="rounded-xl border border-slate-700/50 bg-slate-900/30 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-white">{row.accountName}</span>
                <CurrencyBadge code={row.currency} />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {row.positions} position{row.positions === 1 ? '' : 's'}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-700/40 pt-3 text-xs">
                <div>
                  <span className="block text-slate-500">Invested</span>
                  <span className="text-slate-200">
                    {formatCurrency(
                      row.invested,
                      row.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Market value</span>
                  <span className="font-medium text-white">
                    {formatCurrency(
                      row.marketValue,
                      row.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block text-slate-500">Profit / loss</span>
                  <span className={positive ? 'text-emerald-300' : 'text-rose-300'}>
                    {formatCurrency(
                      pl,
                      row.currency,
                      currencyDisplayPreference,
                      displayLocale,
                      decimalPlaces,
                    )}
                    {plPct != null ? ` (${positive ? '+' : ''}${plPct.toFixed(2)}%)` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
