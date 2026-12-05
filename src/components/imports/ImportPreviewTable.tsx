import React from 'react';
import type { ImportPreviewRow } from '../../types/imports';
import { formatDate } from '../../utils/dateFormat';

interface ImportPreviewTableProps {
  module: string;
  previewRows: ImportPreviewRow[];
  resolvePreviewCategory: (payload: Record<string, unknown>) => string;
  formatDisplayNumber: (
    value: unknown,
    maximumFractionDigits?: number,
    minimumFractionDigits?: number,
  ) => string;
}

const PREVIEW_HEADERS = new Map<string, string[]>([
  ['spending-transactions', ['Date', 'Type', 'Amount', 'Category', 'Description']],
  ['spending-budgets', ['Month', 'Category', 'Amount']],
  [
    'investing-constituents',
    ['ETF Symbol', 'Company', 'Ticker', 'ISIN', 'Weight', 'Date', 'Identifier'],
  ],
  ['investing-orders', ['Date', 'Type', 'Symbol', 'Account', 'Qty', 'Price', 'Currency']],
  ['investing-cams-cas', ['Date', 'Type', 'Symbol', 'Account', 'Qty', 'Price', 'Currency']],
  ['investing-demat-cas', ['ISIN', 'Security', 'Status', 'Depository Qty', 'Lifestack Qty']],
  ['finance-transfers', ['Date', 'From Account', 'To Account', 'Gross Amount', 'Net Received', 'Currency']],
  ['investing-dividends', ['Account', 'Symbol', 'Type', 'Gross', 'Tax', 'Currency', 'Pay Date']],
  ['finance-fx-rates', ['Base', 'Quote', 'Rate', 'As of']],
  ['finance-net-worth-history', ['Date', 'Currency', 'Net Worth', 'Holdings', 'Inv Cash', 'Spd Cash']],
  ['finance-account-statement', ['Date', 'Description', 'Amount', 'Balance']],
]);

export const ImportPreviewTable: React.FC<ImportPreviewTableProps> = ({
  module,
  previewRows,
  resolvePreviewCategory,
  formatDisplayNumber,
}) => {
  const headers = PREVIEW_HEADERS.get(module) ?? [];

  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-semibold text-white">Preview rows (first 100)</h3>
      <div className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-900/50">
        <table className="min-w-full text-xs text-slate-300">
          <thead className="border-b border-slate-800 text-slate-400 bg-slate-950/40">
            <tr>
              <th className="px-3 py-2 text-left">Row</th>
              {headers.map((header) => (
                <th key={header} className="px-3 py-2 text-left">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, previewIndex) => {
              const p = row.payload_json;
              return (
                <tr
                  key={row.row_number}
                  className="border-b border-slate-800 hover:bg-slate-800/40"
                >
                  <td className="px-3 py-2 font-medium text-slate-400">{row.row_number}</td>
                  {module === 'spending-transactions' && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.occurred_at)}</td>
                      <td className="px-3 py-2 uppercase whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            p.type === 'income'
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-rose-950 text-rose-300'
                          }`}
                        >
                          {String(p.type ?? '')}
                        </span>
                      </td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.amount)}</td>
                      <td
                        className="px-3 py-2"
                        data-testid={`import-preview-row-${previewIndex}-category`}
                      >
                        {resolvePreviewCategory(p)}
                      </td>
                      <td
                        className="px-3 py-2 max-w-xs whitespace-normal break-words"
                        title={typeof p.description === 'string' ? p.description : undefined}
                      >
                        {String(p.description ?? '-')}
                      </td>
                    </>
                  )}
                  {module === 'spending-budgets' && (
                    <>
                      <td className="px-3 py-2">{String(p.month_start ?? '')}</td>
                      <td className="px-3 py-2">{resolvePreviewCategory(p)}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.amount)}</td>
                    </>
                  )}
                  {module === 'investing-constituents' && (
                    <>
                      <td className="px-3 py-2 font-semibold text-white">
                        {String(p.instrument_symbol ?? '')}
                      </td>
                      <td className="px-3 py-2">{String(p.company_name ?? '')}</td>
                      <td className="px-3 py-2">{String(p.company_ticker ?? '-')}</td>
                      <td className="px-3 py-2">{String(p.company_isin ?? '-')}</td>
                      <td className="px-3 py-2">
                        {p.weight && !isNaN(parseFloat(String(p.weight)))
                          ? `${formatDisplayNumber(parseFloat(String(p.weight)) * 100, 2)}%`
                          : '-'}
                      </td>
                      <td className="px-3 py-2">{String(p.as_of_date ?? '')}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {p.identifier_status ? (
                          <span
                            title={
                              p.identifier_status === 'resolved'
                                ? 'Matched a known security.'
                                : p.identifier_status === 'ambiguous'
                                  ? 'Matched more than one security — confirm the identifier.'
                                  : 'No match found — the row is accepted but flagged for review.'
                            }
                            className={`px-1.5 py-0.5 rounded text-[10px] uppercase ${
                              p.identifier_status === 'resolved'
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-amber-950 text-amber-300'
                            }`}
                          >
                            {String(p.identifier_status)}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </>
                  )}
                  {(module === 'investing-orders' || module === 'investing-cams-cas') && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.occurred_at)}</td>
                      <td className="px-3 py-2 uppercase whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            p.order_type === 'buy'
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-rose-950 text-rose-300'
                          }`}
                        >
                          {String(p.order_type ?? '')}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-semibold text-white">{String(p.symbol ?? '')}</td>
                      <td className="px-3 py-2">{String(p.account_name ?? '-')}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.quantity, 8, 0)}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.price_per_unit)}</td>
                      <td className="px-3 py-2 uppercase">{String(p.currency ?? '')}</td>
                    </>
                  )}
                  {module === 'investing-demat-cas' && (
                    <>
                      <td className="px-3 py-2 font-semibold text-white">{String(p.isin ?? '')}</td>
                      <td className="px-3 py-2">{String(p.security_name ?? '-')}</td>
                      <td className="px-3 py-2 uppercase whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            p.status === 'match'
                              ? 'bg-emerald-950 text-emerald-300'
                              : p.status === 'quantity_drift'
                                ? 'bg-amber-950 text-amber-300'
                                : 'bg-rose-950 text-rose-300'
                          }`}
                        >
                          {p.status ? String(p.status).replace(/_/g, ' ') : '-'}
                        </span>
                        {p.corporate_action_suspected ? (
                          <span className="ml-1 rounded bg-amber-950 px-1.5 py-0.5 text-[10px] text-amber-300">
                            split?
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">
                        {p.depository_quantity == null
                          ? '-'
                          : formatDisplayNumber(p.depository_quantity, 8, 0)}
                      </td>
                      <td className="px-3 py-2">
                        {p.lifestack_quantity == null
                          ? '-'
                          : formatDisplayNumber(p.lifestack_quantity, 8, 0)}
                      </td>
                    </>
                  )}
                  {module === 'finance-transfers' && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.occurred_at)}</td>
                      <td className="px-3 py-2">{String(p.from_account ?? '-')}</td>
                      <td className="px-3 py-2">{String(p.to_account ?? '-')}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.gross_amount)}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.net_amount_received)}</td>
                      <td className="px-3 py-2 uppercase">
                        {p.from_currency === p.to_currency
                          ? String(p.from_currency ?? '')
                          : `${String(p.from_currency ?? '')} → ${String(p.to_currency ?? '')}`}
                      </td>
                    </>
                  )}
                  {module === 'investing-dividends' && (
                    <>
                      <td className="px-3 py-2">{String(p.account_name ?? '-')}</td>
                      <td className="px-3 py-2 font-semibold text-white">{String(p.symbol ?? '')}</td>
                      <td className="px-3 py-2 capitalize">{String(p.income_type ?? '')}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.gross_amount)}</td>
                      <td className="px-3 py-2">
                        {p.tax_withheld == null ? '-' : formatDisplayNumber(p.tax_withheld)}
                      </td>
                      <td className="px-3 py-2 uppercase">{String(p.currency ?? '')}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.pay_date)}</td>
                    </>
                  )}
                  {module === 'finance-fx-rates' && (
                    <>
                      <td className="px-3 py-2 uppercase font-semibold text-white">
                        {String(p.base_currency_code ?? '')}
                      </td>
                      <td className="px-3 py-2 uppercase">{String(p.quote_currency_code ?? '')}</td>
                      <td className="px-3 py-2">{formatDisplayNumber(p.rate, 10, 0)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.as_of_date)}</td>
                    </>
                  )}
                  {module === 'finance-net-worth-history' && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.date)}</td>
                      <td className="px-3 py-2 uppercase">{String(p.reporting_currency ?? '')}</td>
                      <td className="px-3 py-2 font-semibold text-white">
                        {formatDisplayNumber(p.total_net_worth)}
                      </td>
                      <td className="px-3 py-2">
                        {p.holdings_value == null ? '-' : formatDisplayNumber(p.holdings_value)}
                      </td>
                      <td className="px-3 py-2">
                        {p.investing_cash == null ? '-' : formatDisplayNumber(p.investing_cash)}
                      </td>
                      <td className="px-3 py-2">
                        {p.spending_cash == null ? '-' : formatDisplayNumber(p.spending_cash)}
                      </td>
                    </>
                  )}
                  {module === 'finance-account-statement' && (
                    <>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(p.occurred_at)}</td>
                      <td
                        className="px-3 py-2 max-w-xs whitespace-normal break-words"
                        title={typeof p.description === 'string' ? p.description : undefined}
                      >
                        {String(p.description ?? '-')}
                      </td>
                      <td
                        className={`px-3 py-2 font-mono ${
                          Number(p.amount) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatDisplayNumber(p.amount)}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-300">
                        {p.balance != null ? formatDisplayNumber(p.balance) : '-'}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
