import React from 'react';
import type { MonthBudgetStatus } from '../../types/spending';
import { formatCurrency } from '../../utils/numberFormat';

interface MonthBudgetStatusSectionProps {
  status: MonthBudgetStatus;
  displayCurrency: string;
  currencyDisplayPreference: 'symbol' | 'code';
  displayLocale: string;
  decimalPlaces: number;
}

export const MonthBudgetStatusSection: React.FC<MonthBudgetStatusSectionProps> = ({
  status,
  displayCurrency,
  currencyDisplayPreference,
  displayLocale,
  decimalPlaces,
}) => (
  <section
    className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
    data-testid="budget-month-status"
  >
    {status.overall && (
      <div
        data-testid="budget-overall-limit"
        className="rounded-xl border border-cyan-900/70 bg-cyan-950/20 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-white">Overall monthly limit</h3>
          <span className="text-sm text-slate-300">
            {formatCurrency(
              Number(status.overall.spent),
              displayCurrency,
              currencyDisplayPreference,
              displayLocale,
              decimalPlaces,
            )}
            {' / '}
            {formatCurrency(
              Number(status.overall.limit),
              displayCurrency,
              currencyDisplayPreference,
              displayLocale,
              decimalPlaces,
            )}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          {status.overall.status.replace('_', ' ')} ·{' '}
          {formatCurrency(
            Number(status.overall.remaining),
            displayCurrency,
            currencyDisplayPreference,
            displayLocale,
            decimalPlaces,
          )}{' '}
          remaining
        </p>
      </div>
    )}
    <div data-testid="budget-uncovered-spend" className="flex justify-between gap-3 text-sm">
      <span className="text-slate-300">Not covered by a budget</span>
      <span className="font-medium text-white">
        {formatCurrency(
          Number(status.uncovered_spend),
          displayCurrency,
          currencyDisplayPreference,
          displayLocale,
          decimalPlaces,
        )}
      </span>
    </div>
    {status.lines.map((line) => (
      <div
        key={
          line.category_id ??
          line.category_group_id ??
          line.category_name ??
          line.category_group_name
        }
        className="flex justify-between gap-3 border-t border-slate-800 pt-2 text-sm"
      >
        <span className="text-slate-300">
          {line.category_group_name ?? line.category_name ?? 'Budget'}
        </span>
        <span className="text-slate-400">
          {formatCurrency(
            Number(line.spent),
            displayCurrency,
            currencyDisplayPreference,
            displayLocale,
            decimalPlaces,
          )}
          {' / '}
          {formatCurrency(
            Number(line.limit),
            displayCurrency,
            currencyDisplayPreference,
            displayLocale,
            decimalPlaces,
          )}
        </span>
      </div>
    ))}
  </section>
);
