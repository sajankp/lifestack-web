import { normalizeToReportingCurrency, toNumber } from '../../utils/numberFormat';
import type { Holding, InvestingSummary } from '../../types/investing';
import type { IdentifierFieldsValue } from './IdentifierFields';
import { deriveBookValue, type SortDir } from './format';

export const EMPTY_IDENTITY: IdentifierFieldsValue = { ticker: '', isin: '', exchange: '' };

export const identityChanged = (a: IdentifierFieldsValue, b: IdentifierFieldsValue): boolean =>
  a.ticker.trim().toUpperCase() !== b.ticker.trim().toUpperCase() ||
  a.isin.trim().toUpperCase() !== b.isin.trim().toUpperCase() ||
  a.exchange.trim().toUpperCase() !== b.exchange.trim().toUpperCase();

export const extractApiErrorDetail = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
  (error as Error)?.message ??
  fallback;

export const HOLDINGS_PAGE_SIZE = 25;

// Mobile sort options mirror desktop SortableHeader `col` props so both layouts drive the same state.
export const HOLDINGS_SORT_OPTIONS = [
  { value: 'symbol', label: 'Symbol' },
  { value: 'instrument_type', label: 'Asset Type' },
  { value: 'account_name', label: 'Account' },
  { value: 'currency', label: 'Currency' },
  { value: 'quantity', label: 'Qty' },
  { value: 'avg_cost', label: 'Avg Cost' },
  { value: 'book_value', label: 'Book Value' },
  { value: 'current_price', label: 'Unit Price' },
  { value: 'current_value', label: 'Current Value' },
  { value: 'gain_loss', label: 'Gain / Loss' },
];

export interface AccountBreakdownRow {
  accountId: string;
  accountName: string;
  currency: string;
  positions: number;
  invested: number;
  marketValue: number;
}

export function sortHoldingsList(
  holdings: Holding[],
  sortCol: string,
  sortDir: SortDir,
  summary: InvestingSummary | undefined,
): Holding[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  const norm = (val: unknown, currency: string) =>
    normalizeToReportingCurrency(
      val as number | string | null | undefined,
      currency,
      summary?.reporting_currency,
      summary?.fx_rates_used,
    );

  return [...holdings].sort((a, b) => {
    switch (sortCol) {
      case 'symbol':
        return dir * a.symbol.localeCompare(b.symbol);
      case 'instrument_type':
        return dir * (a.instrument_type ?? 'stock').localeCompare(b.instrument_type ?? 'stock');
      case 'account_name':
        return dir * a.account_name.localeCompare(b.account_name);
      case 'currency':
        return dir * (a.currency ?? 'USD').localeCompare(b.currency ?? 'USD');
      case 'quantity':
        return dir * (toNumber(a.quantity) - toNumber(b.quantity));
      case 'avg_cost':
        return dir * (norm(a.avg_cost, a.currency) - norm(b.avg_cost, b.currency));
      case 'book_value':
        return dir * (norm(deriveBookValue(a), a.currency) - norm(deriveBookValue(b), b.currency));
      case 'current_price':
        return (
          dir *
          (norm(a.current_price ?? a.avg_cost, a.currency) -
            norm(b.current_price ?? b.avg_cost, b.currency))
        );
      case 'current_value':
        return (
          dir *
          (norm(a.current_value ?? deriveBookValue(a), a.currency) -
            norm(b.current_value ?? deriveBookValue(b), b.currency))
        );
      case 'gain_loss':
        return dir * (norm(a.gain_loss ?? 0, a.currency) - norm(b.gain_loss ?? 0, b.currency));
      default:
        return 0;
    }
  });
}

export function sumHoldingsInReportingCurrency(
  holdings: Holding[],
  getValue: (holding: Holding) => number,
  summary: InvestingSummary | undefined,
): { amount: number; currency: string } | null {
  const currencies = new Set(holdings.map((item) => item.currency?.toUpperCase() || 'USD'));
  if (currencies.size === 0) return null;
  if (currencies.size === 1) {
    const [currency] = [...currencies];
    const amount = holdings.reduce((acc, item) => acc + getValue(item), 0);
    return { amount, currency };
  }
  const reportingCurrency = summary?.reporting_currency;
  if (!reportingCurrency) return null;
  const fxRates = new Map<string, string | number>(
    Object.entries(summary.fx_rates_used ?? {}) as Array<[string, string | number]>,
  );
  let total = 0;
  for (const h of holdings) {
    const c = (h.currency ?? 'USD').toUpperCase();
    const value = getValue(h);
    if (c === reportingCurrency.toUpperCase()) {
      total += value;
    } else {
      const rate = fxRates.get(c);
      if (rate == null) return null;
      total += value * toNumber(rate);
    }
  }
  return { amount: total, currency: reportingCurrency };
}

export function buildAccountBreakdown(holdings: Holding[]): AccountBreakdownRow[] {
  const groups = new Map<string, AccountBreakdownRow>();
  for (const h of holdings) {
    const currency = (h.currency ?? 'USD').toUpperCase();
    const key = `${h.account_id}::${currency}`;
    const invested = deriveBookValue(h);
    const price = toNumber(h.current_price ?? h.avg_cost);
    const marketValue = toNumber(h.quantity) * price;
    const existing = groups.get(key);
    if (existing) {
      existing.positions += 1;
      existing.invested += invested;
      existing.marketValue += marketValue;
    } else {
      groups.set(key, {
        accountId: h.account_id,
        accountName: h.account_name || 'Unknown account',
        currency,
        positions: 1,
        invested,
        marketValue,
      });
    }
  }
  return Array.from(groups.values()).sort(
    (a, b) => a.accountName.localeCompare(b.accountName) || a.currency.localeCompare(b.currency),
  );
}
