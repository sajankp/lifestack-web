import { z } from 'zod';

// ─── Zod Schemas with default values for test resiliency ────────────────────
// Single source of truth for investing API shapes (G4): response types are
// derived from these schemas; request payload types stay plain interfaces.

export const InstrumentTypeSchema = z.enum(['stock', 'etf', 'mutual_fund']).default('stock');
export type InstrumentType = z.infer<typeof InstrumentTypeSchema>;

export const HoldingSchema = z.object({
  public_id: z.string().default(''),
  symbol: z.string().default(''),
  instrument_type: InstrumentTypeSchema.optional(),
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  quantity: z.union([z.number(), z.string()]).default(0),
  avg_cost: z.union([z.number(), z.string()]).default(0),
  currency: z.string().default(''),
  source_type: z.string().optional(),
  price_as_of: z.string().nullish(),
  price_source: z.string().nullish(),
  current_price: z.union([z.number(), z.string()]).optional(),
  current_value: z.union([z.number(), z.string()]).optional(),
  book_value: z.union([z.number(), z.string()]).optional(),
  gain_loss: z.union([z.number(), z.string()]).optional(),
  gain_loss_pct: z.union([z.number(), z.string()]).optional(),
  halal_verdict: z.string().nullable().optional(),
  theme_tags: z.array(z.string()).default([]),
  created_at: z.string().default(''),
  updated_at: z.string().default(''),
});

export type Holding = z.infer<typeof HoldingSchema>;

export interface HoldingUpdate {
  symbol?: string;
  quantity?: number;
  avg_cost?: number;
  currency?: string;
  instrument_type?: InstrumentType;
}

export const InstrumentSchema = z.object({
  public_id: z.string().default(''),
  symbol: z.string().default(''),
  name: z.string().default(''),
  instrument_type: InstrumentTypeSchema,
  company_id: z.string().nullable().default(null),
  ticker: z.string().nullable().default(null),
  isin: z.string().nullable().default(null),
  exchange: z.string().nullable().default(null),
  /** "IN" | "US" per-holding tax-regime override (spec-099), or null. */
  exchange_country_override: z.string().nullable().catch(null).default(null),
  /** Months each purchase stays locked (ELSS: 36); null = no lock-in (spec-113 §5.5). */
  lock_in_months: z.number().nullable().catch(null).default(null),
  /** 36 when the name says ELSS / Tax Saver and nothing is set yet. Suggested, never applied. */
  lock_in_suggestion: z.number().nullable().catch(null).default(null),
  is_active: z.boolean().default(true),
  created_at: z.string().default(''),
  updated_at: z.string().default(''),
});

export type Instrument = z.infer<typeof InstrumentSchema>;

export interface InstrumentCreate {
  symbol: string;
  name: string;
  instrument_type: InstrumentType;
  ticker?: string;
  isin?: string;
  exchange?: string;
}

export interface InstrumentUpdate {
  name?: string;
  instrument_type?: InstrumentType;
  ticker?: string;
  isin?: string;
  exchange?: string;
  /** Months of lock-in per purchase, or null to clear it. */
  lock_in_months?: number | null;
}

// GET /v1/investing/reference/resolve (api spec-083 §5.4) — advisory lookup used
// by the identifier-hint UX (spec-010 §3.1/§3.2/§3.5); the API schema/resolver
// remain the authoritative gate (spec-010 §5), this is UI feedback only.
export const IdentifierStatusSchema = z.enum(['resolved', 'unresolved', 'ambiguous']);
export type IdentifierStatus = z.infer<typeof IdentifierStatusSchema>;

export const ReferenceResolveResultSchema = z.object({
  identifier_status: IdentifierStatusSchema.catch('unresolved'),
  isin: z.string().nullable().default(null),
  ticker: z.string().nullable().default(null),
  exchange: z.string().nullable().default(null),
  name: z.string().nullable().default(null),
  security_type: z.string().nullable().default(null),
});

export type ReferenceResolveResult = z.infer<typeof ReferenceResolveResultSchema>;

export const InstrumentConstituentSchema = z.object({
  company_id: z.string().default(''),
  company_name: z.string().default(''),
  company_ticker: z.string().nullable().default(null),
  company_isin: z.string().nullable().default(null),
  weight: z.string().default('0'),
  as_of_date: z.string().default(''),
  source: z.string().default(''),
});

export type InstrumentConstituent = z.infer<typeof InstrumentConstituentSchema>;

export const CashBalanceSchema = z.object({
  public_id: z.string().default(''),
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  balance: z.union([z.number(), z.string()]).default(0),
  currency: z.string().default(''),
  as_of: z.string().default(''),
  trigger_type: z.string().nullable().default(null),
  trigger_ref: z.string().nullable().default(null),
  created_at: z.string().default(''),
  updated_at: z.string().default(''),
});

export type CashBalance = z.infer<typeof CashBalanceSchema>;

export interface CashBalanceCreate {
  account_id: string;
  balance: number;
  currency: string;
  as_of: string;
}

export interface CashBalanceUpdate {
  balance?: number;
  currency?: string;
  as_of?: string;
}

export const DIVIDEND_INCOME_TYPES = ['dividend', 'interest', 'coupon'] as const;
export type DividendIncomeType = (typeof DIVIDEND_INCOME_TYPES)[number];

export const DividendSchema = z.object({
  public_id: z.string().default(''),
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  credit_account_id: z.string().nullable().default(null),
  credit_account_name: z.string().nullable().default(null),
  holding_id: z.string().nullable().default(null),
  symbol: z.string().nullable().default(null),
  income_type: z.string().default('dividend'),
  gross_amount: z.union([z.number(), z.string()]).default(0),
  tax_withheld: z.union([z.number(), z.string()]).default(0),
  net_amount: z.union([z.number(), z.string()]).default(0),
  currency: z.string().default(''),
  pay_date: z.string().default(''),
  external_ref: z.string().nullable().default(null),
  notes: z.string().nullable().default(null),
  created_at: z.string().default(''),
  updated_at: z.string().default(''),
});

export type Dividend = z.infer<typeof DividendSchema>;

export interface DividendCreate {
  account_id: string;
  credit_account_id?: string | null;
  symbol?: string | null;
  income_type: DividendIncomeType;
  gross_amount: number;
  tax_withheld?: number;
  currency: string;
  pay_date: string;
  external_ref?: string | null;
  notes?: string | null;
}

export interface DividendUpdate {
  credit_account_id?: string | null;
  symbol?: string | null;
  income_type?: DividendIncomeType;
  gross_amount?: number;
  tax_withheld?: number;
  currency?: string;
  pay_date?: string;
  external_ref?: string | null;
  notes?: string | null;
}

export interface DividendBulkImportRow {
  account_id: string;
  symbol?: string | null;
  income_type: DividendIncomeType;
  gross_amount: number;
  tax_withheld?: number;
  currency: string;
  pay_date: string;
  external_ref?: string | null;
  notes?: string | null;
}

export const DividendBulkImportResultSchema = z.object({
  imported: z.number().default(0),
  updated: z.number().default(0),
  skipped: z.number().default(0),
  rejected: z.array(z.object({ row: z.number(), reason: z.string() })).default([]),
});

export type DividendBulkImportResult = z.infer<typeof DividendBulkImportResultSchema>;

export const PaginatedDividendsSchema = z.object({
  items: z.array(DividendSchema).default([]),
  total: z.number().default(0),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
});

export const OrderTypeSchema = z.enum(['buy', 'sell']).default('buy');
export type OrderType = z.infer<typeof OrderTypeSchema>;

export const InvestingOrderSchema = z.object({
  public_id: z.string().default(''),
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  order_type: OrderTypeSchema,
  symbol: z.string().default(''),
  instrument_type: z.string().nullable().default(null),
  quantity: z.union([z.number(), z.string()]).default(0),
  price_per_unit: z.union([z.number(), z.string()]).default(0),
  gross_amount: z.union([z.number(), z.string()]).default(0),
  brokerage_fee: z.union([z.number(), z.string()]).default(0),
  tax_amount: z.union([z.number(), z.string()]).default(0),
  other_fees: z.union([z.number(), z.string()]).default(0),
  net_amount: z.union([z.number(), z.string()]).default(0),
  currency: z.string().default(''),
  exchange_name: z.string().nullable().default(null),
  occurred_at: z.string().default(''),
  notes: z.string().nullable().default(null),
  realized_gain_loss: z.union([z.number(), z.string()]).nullable().default(null),
  avg_cost_at_sale: z.union([z.number(), z.string()]).nullable().default(null),
  source_type: z.string().nullable().default(null),
  created_at: z.string().default(''),
});

export type InvestingOrder = z.infer<typeof InvestingOrderSchema>;

export interface InvestingOrderCreate {
  account_id: string;
  order_type: OrderType;
  instrument_type: InstrumentType;
  instrument_name: string;
  symbol: string;
  quantity: number;
  price_per_unit: number;
  currency: string;
  brokerage_fee?: number;
  tax_amount?: number;
  other_fees?: number;
  exchange_name?: string;
  occurred_at: string;
  notes?: string;
}

export interface InvestingOrderUpdate {
  order_type?: OrderType;
  quantity?: number;
  price_per_unit?: number;
  brokerage_fee?: number;
  tax_amount?: number;
  other_fees?: number;
  exchange_name?: string;
  occurred_at?: string;
  notes?: string;
}

export interface InvestingOrderBulkCreate {
  account_id: string;
  orders: InvestingOrderCreate[];
}

export const InvestingSummarySchema = z.object({
  portfolio_value: z.union([z.number(), z.string()]).nullable().default(null),
  holdings_count: z.number().default(0),
  cash_total: z.union([z.number(), z.string()]).nullable().default(null),
  currency_breakdown: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  daily_change: z.union([z.number(), z.string()]).nullable().default(null),
  reporting_currency: z.string().nullable().default(null),
  valuation_status: z.string().default(''),
  fx_rates_used: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});

export type InvestingSummary = z.infer<typeof InvestingSummarySchema>;

export const ExposureCompanyRowSchema = z.object({
  company_id: z.string().default(''),
  company_name: z.string().default(''),
  company_ticker: z.string().nullable().default(null),
  direct_exposure: z.string().default('0'),
  lookthrough_exposure: z.string().default('0'),
});

export type ExposureCompanyRow = z.infer<typeof ExposureCompanyRowSchema>;

export const ExposureAnalyticsSchema = z.object({
  as_of_date: z.string().default(''),
  oldest_price_as_of: z.string().nullish(),
  analysis_status: z.enum(['complete', 'partial', 'unavailable']).default('complete'),
  valuation_basis: z.string().default('market_value'),
  currency: z.string().nullable().default(null),
  fx_as_of: z.string().nullable().default(null),
  fx_rates_used: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  snapshot_coverage: z.string().default('0'),
  valuation_status: z.enum(['empty', 'complete', 'partial', 'unavailable']).default('empty'),
  eligible_holding_count: z.number().default(0),
  valued_holding_count: z.number().default(0),
  staleness_days: z.number().nullable().default(null),
  warnings: z.array(z.string()).default([]),
  display_threshold_pct: z.string().default('0'),
  hidden_exposure_count: z.number().default(0),
  exposure: z.array(ExposureCompanyRowSchema).default([]),
  total_direct_exposure: z.string().nullable().default(null),
  total_lookthrough_exposure: z.string().nullable().default(null),
});

export type ExposureAnalytics = z.infer<typeof ExposureAnalyticsSchema>;

export const OverlapRowSchema = z.object({
  company_id: z.string().default(''),
  company_name: z.string().default(''),
  company_ticker: z.string().nullable().default(null),
  overlap_exposure: z.string().default('0'),
  portfolio_share: z.string().default('0'),
});

export type OverlapRow = z.infer<typeof OverlapRowSchema>;

export const OverlapAnalyticsSchema = z.object({
  as_of_date: z.string().default(''),
  analysis_status: z.enum(['complete', 'partial', 'unavailable']).default('complete'),
  valuation_basis: z.string().default('market_value'),
  currency: z.string().nullable().default(null),
  fx_as_of: z.string().nullable().default(null),
  fx_rates_used: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  snapshot_coverage: z.string().default('0'),
  warnings: z.array(z.string()).default([]),
  display_threshold_pct: z.string().default('0'),
  hidden_overlap_count: z.number().default(0),
  top_5_concentration_pct: z.string().default('0'),
  top_10_concentration_pct: z.string().default('0'),
  duplicate_exposure_index: z.string().default('0'),
  overlaps: z.array(OverlapRowSchema).default([]),
});

export type OverlapAnalytics = z.infer<typeof OverlapAnalyticsSchema>;

export const PerformanceSummarySchema = z.object({
  total_value: z.union([z.number(), z.string()]).default(0),
  total_cost: z.union([z.number(), z.string()]).default(0),
  portfolio_value: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  invested_value: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  cash_total: z.union([z.number(), z.string()]).default(0),
  total_gain_loss: z.union([z.number(), z.string()]).default(0),
  total_gain_loss_pct: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  daily_change: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  daily_change_pct: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  snapshot_date: z.string().default(''),
  previous_snapshot_date: z.string().nullable().catch(null).default(null),
  currency: z.string().default(''),
  valuation_status: z.enum(['current', 'estimated', 'empty']).default('empty'),
  holdings_count: z.number().default(0),
  fx_rates_used: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});

export type PerformanceSummary = z.infer<typeof PerformanceSummarySchema>;

export const PositionMetricsSchema = z.object({
  xirr: z.union([z.number(), z.string()]).nullable().default(null),
  annualized_return_pct: z.union([z.number(), z.string()]).nullable().default(null),
  annualization_reliable: z.boolean().default(false),
  holding_days: z.number().nullable().default(null),
  total_return_pct: z.union([z.number(), z.string()]).nullable().default(null),
  realized: z.union([z.number(), z.string()]).default(0),
  unrealized: z.union([z.number(), z.string()]).default(0),
  market_value: z.union([z.number(), z.string()]).default(0),
  invested: z.union([z.number(), z.string()]).default(0),
});
export type PositionMetrics = z.infer<typeof PositionMetricsSchema>;

const ScopeReturnMetricsFields = {
  xirr: z.union([z.number(), z.string()]).nullable().default(null),
  annualized_return_pct: z.union([z.number(), z.string()]).nullable().default(null),
  annualization_reliable: z.boolean().default(false),
  holding_days: z.number().nullable().default(null),
  // Simple (non-annualized) total return — the INV-7 display for sub-year
  // spans, where no annualized figure (XIRR included) may be shown.
  total_return_pct: z.union([z.number(), z.string()]).nullable().default(null),
  realized: z.union([z.number(), z.string()]).default(0),
  unrealized: z.union([z.number(), z.string()]).default(0),
  data_quality: z.string().default('complete'),
  open: PositionMetricsSchema,
  closed: PositionMetricsSchema,
};

export const MaxDrawdownSchema = z.object({
  pct: z.union([z.number(), z.string()]).default(0),
  peak_date: z.string().default(''),
  trough_date: z.string().default(''),
});
export type MaxDrawdown = z.infer<typeof MaxDrawdownSchema>;

export const OverallReturnMetricsSchema = z.object({
  ...ScopeReturnMetricsFields,
  max_drawdown: MaxDrawdownSchema.nullable().default(null),
});
export type OverallReturnMetrics = z.infer<typeof OverallReturnMetricsSchema>;

export const AccountReturnMetricsSchema = z.object({
  ...ScopeReturnMetricsFields,
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  currency: z.string().default(''),
});
export type AccountReturnMetrics = z.infer<typeof AccountReturnMetricsSchema>;

export const CurrencyReturnMetricsSchema = z.object({
  ...ScopeReturnMetricsFields,
  currency: z.string().default(''),
});
export type CurrencyReturnMetrics = z.infer<typeof CurrencyReturnMetricsSchema>;

export const ReturnMetricsResponseSchema = z.object({
  currency: z.string().nullable().default(null),
  valuation_status: z.string().default('current'),
  overall: OverallReturnMetricsSchema,
  by_account: z.array(AccountReturnMetricsSchema).default([]),
  by_currency: z.array(CurrencyReturnMetricsSchema).default([]),
});
export type ReturnMetricsResponse = z.infer<typeof ReturnMetricsResponseSchema>;

export const CorporateActionTypeSchema = z.enum(['split', 'bonus']).default('split');
export type CorporateActionType = z.infer<typeof CorporateActionTypeSchema>;

export const CorporateActionSchema = z.object({
  public_id: z.string().default(''),
  account_id: z.string().default(''),
  account_name: z.string().default(''),
  symbol: z.string().default(''),
  action_type: CorporateActionTypeSchema,
  ratio_base: z.union([z.number(), z.string()]).default(1),
  ratio_quote: z.union([z.number(), z.string()]).default(1),
  ex_date: z.string().default(''),
  notes: z.string().nullable().default(null),
  created_at: z.string().default(''),
});

export type CorporateAction = z.infer<typeof CorporateActionSchema>;

export interface CorporateActionCreate {
  account_id: string;
  symbol: string;
  action_type: CorporateActionType;
  ratio_base: number;
  ratio_quote: number;
  ex_date: string;
  notes?: string | null;
}

export const PaginatedCorporateActionsSchema = z.object({
  items: z.array(CorporateActionSchema).default([]),
  total: z.number().default(0),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
});

export const PerformanceHistoryPointSchema = z.object({
  snapshot_date: z.string().default(''),
  total_value: z.union([z.number(), z.string()]).default(0),
  holdings_value: z.union([z.number(), z.string()]).optional(),
  total_cost: z.union([z.number(), z.string()]).optional(),
  cost_basis: z.union([z.number(), z.string()]).optional(),
  cash_value: z.union([z.number(), z.string()]).optional(),
  cash_balance: z.union([z.number(), z.string()]).optional(),
  unrealized_gain_loss: z.union([z.number(), z.string()]).optional(),
  unrealized_gain_loss_pct: z.union([z.number(), z.string()]).nullable().optional(),
  unrealized_gain: z.union([z.number(), z.string()]).optional(),
  unrealized_gain_pct: z.union([z.number(), z.string()]).optional(),
  benchmark_value: z.union([z.number(), z.string()]).nullable().optional(),
  benchmark_return_pct: z.union([z.number(), z.string()]).nullable().optional(),
});

export type PerformanceHistoryPoint = z.infer<typeof PerformanceHistoryPointSchema>;

export const PerformanceHistoryResponseSchema = z.object({
  currency: z.string().nullable().default(null),
  points: z.array(PerformanceHistoryPointSchema).default([]),
  net_change: z.union([z.number(), z.string()]).optional().default(0),
  net_change_pct: z.union([z.number(), z.string()]).optional().default(0),
  benchmark_symbol: z.string().nullable().optional(),
  alpha_pct: z.union([z.number(), z.string()]).nullable().optional(),
  benchmark_return_pct: z.union([z.number(), z.string()]).nullable().optional(),
});
export type PerformanceHistoryResponse = z.infer<typeof PerformanceHistoryResponseSchema>;

export const AssetClassAllocationItemSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.union([z.number(), z.string()]).default(0),
  pct: z.number().default(0),
  count: z.number().default(0),
});
export type AssetClassAllocationItem = z.infer<typeof AssetClassAllocationItemSchema>;

export const SectorAllocationItemSchema = z.object({
  sector: z.string().default('Unclassified'),
  value: z.union([z.number(), z.string()]).default(0),
  pct: z.number().default(0),
});
export type SectorAllocationItem = z.infer<typeof SectorAllocationItemSchema>;

export const PortfolioAllocationResponseSchema = z.object({
  as_of_date: z.string().default(''),
  currency: z.string().default('USD'),
  total_portfolio_value: z.union([z.number(), z.string()]).default(0),
  holdings_value: z.union([z.number(), z.string()]).default(0),
  cash_value: z.union([z.number(), z.string()]).default(0),
  asset_classes: z.array(AssetClassAllocationItemSchema).default([]),
  sectors: z.array(SectorAllocationItemSchema).default([]),
  lookthrough: z.boolean().default(false),
  fund_coverage: z.array(z.unknown()).default([]),
  warnings: z.array(z.string()).default([]),
});
export type PortfolioAllocationResponse = z.infer<typeof PortfolioAllocationResponseSchema>;

export const MonthlyDividendPointSchema = z
  .object({
    month: z.string().default(''),
    gross_amount: z.union([z.number(), z.string()]).default(0),
    tax_withheld: z.union([z.number(), z.string()]).optional().default(0),
    net_amount: z.union([z.number(), z.string()]).default(0),
    payment_count: z.number().optional(),
    count: z.number().optional(),
  })
  .transform((data) => ({
    ...data,
    payment_count: data.payment_count ?? data.count ?? 0,
    count: data.count ?? data.payment_count ?? 0,
  }));
export type MonthlyDividendPoint = z.infer<typeof MonthlyDividendPointSchema>;

export const DividendHistoryResponseSchema = z
  .object({
    currency: z.string().default('USD'),
    monthly_history: z.array(MonthlyDividendPointSchema).optional(),
    points: z.array(MonthlyDividendPointSchema).optional(),
    trailing_12m_dividends: z.union([z.number(), z.string()]).optional(),
    trailing_12m_total: z.union([z.number(), z.string()]).optional(),
    total_dividends_received: z.union([z.number(), z.string()]).optional(),
    all_time_total: z.union([z.number(), z.string()]).optional(),
  })
  .transform((data) => {
    const pointsList = data.monthly_history ?? data.points ?? [];
    const trailing12m = data.trailing_12m_dividends ?? data.trailing_12m_total ?? 0;
    const allTime = data.total_dividends_received ?? data.all_time_total ?? 0;
    return {
      currency: data.currency,
      monthly_history: pointsList,
      points: pointsList,
      trailing_12m_dividends: trailing12m,
      trailing_12m_total: trailing12m,
      total_dividends_received: allTime,
      all_time_total: allTime,
    };
  });
export type DividendHistoryResponse = z.infer<typeof DividendHistoryResponseSchema>;

// ── Capital gains tax (spec-099) ─────────────────────────────────────────

export const TaxBucketSchema = z.object({
  regime: z.string().default('foreign'),
  section: z.string().default(''),
  rate_pct: z.string().default('0'),
  gain_native: z.string().default('0'),
  gain_inr: z.string().default('0'),
  fees_native: z.string().default('0'),
  fees_inr: z.string().default('0'),
  exemption_applied: z.string().default('0'),
  tax: z.string().default('0'),
  sell_count: z.number().default(0),
  lot_count: z.number().default(0),
  // spec-114: what loss set-off did to this bucket; taxable_inr is what the rate applies to.
  set_off_inr: z.string().default('0'),
  carry_forward_set_off_inr: z.string().default('0'),
  taxable_inr: z.string().default('0'),
});
export type TaxBucket = z.infer<typeof TaxBucketSchema>;

// spec-114: "₹X of <loss_from> set off against <applied_to> at <rate_pct> (a fraction)".
export const TaxSetOffStepSchema = z.object({
  loss_from: z.string().default(''),
  applied_to: z.string().default(''),
  amount_inr: z.string().default('0'),
  rate_pct: z.string().default('0'),
});
export type TaxSetOffStep = z.infer<typeof TaxSetOffStepSchema>;

export const TaxCarryForwardRowSchema = z.object({
  public_id: z.string().nullable().catch(null).default(null),
  applies_to_fy: z.string().default(''),
  arising_fy: z.string().default(''),
  term: z.string().default(''),
  amount_inr: z.string().default('0'),
  used_inr: z.string().default('0'),
  remaining_inr: z.string().default('0'),
  note: z.string().nullable().catch(null).default(null),
});
export type TaxCarryForwardRow = z.infer<typeof TaxCarryForwardRowSchema>;

export const TaxFxRateSchema = z.object({
  month: z.string().default(''),
  specified_date: z.string().default(''),
  currency: z.string().default('INR'),
  rate: z.string().default('0'),
  source: z.string().default('app_rate_estimate'),
  is_estimated: z.boolean().default(false),
});
export type TaxFxRate = z.infer<typeof TaxFxRateSchema>;

export const TaxSlabSchema = z.object({
  rate_pct: z.string().default('0'),
  source: z.string().default('derived'),
  tax_regime: z.string().default('new'),
  surcharge_pct: z.string().default('0'),
  surcharge_source: z.string().default('derived'),
  cess_pct: z.string().default('4'),
  rebate_amount: z.string().default('0'),
  total_income_considered: z.string().default('0'),
  marginal_relief_applied: z.boolean().default(false),
});
export type TaxSlab = z.infer<typeof TaxSlabSchema>;

export const TaxPositionSchema = z.object({
  symbol: z.string().default(''),
  account_name: z.string().default(''),
  instrument_type: z.string().default('stock'),
  currency: z.string().default('INR'),
  quantity: z.string().default('0'),
  cost_per_unit: z.string().default('0'),
  acquired_at: z.string().default(''),
  sold_at: z.string().default(''),
  long_term_mark_date: z.string().default(''),
  holding_months: z.number().default(0),
  is_long_term: z.boolean().default(false),
  regime: z.string().default('foreign'),
  classified_by: z.string().default(''),
  classification_detail: z.string().default(''),
  gain_native: z.string().default('0'),
  gain_inr: z.string().default('0'),
  fees_native: z.string().default('0'),
  sale_price_per_unit: z.string().default('0'),
});
export type TaxPosition = z.infer<typeof TaxPositionSchema>;

export const TaxSummarySchema = z.object({
  status: z.string().default('success'),
  fy_label: z.string().default(''),
  currency: z.string().default('INR'),
  buckets: z.record(z.string(), TaxBucketSchema).default({}),
  total_gain_inr: z.string().default('0'),
  total_tax_inr: z.string().default('0'),
  effective_rate_pct: z.string().default('0'),
  slab: TaxSlabSchema.nullable().catch(null).default(null),
  fx_rates: z.array(TaxFxRateSchema).default([]),
  positions: z.array(TaxPositionSchema).default([]),
  assumptions: z.array(z.string()).default([]),
  disclaimers: z.array(z.string()).default([]),
  reconciliation_failures: z.array(z.record(z.string(), z.string())).default([]),
  missing_fx_rates: z
    .array(z.object({ month: z.string().default(''), currency: z.string().default('') }))
    .default([]),
  message: z.string().nullable().catch(null).default(null),
  unabsorbed_loss: z
    .object({ short_term: z.string().default('0'), long_term: z.string().default('0') })
    .default({ short_term: '0', long_term: '0' }),
  set_off_steps: z.array(TaxSetOffStepSchema).default([]),
  carry_forward: z
    .object({
      used: z.array(TaxCarryForwardRowSchema).default([]),
      remaining: z.array(TaxCarryForwardRowSchema).default([]),
      expired: z.array(TaxCarryForwardRowSchema).default([]),
    })
    .default({ used: [], remaining: [], expired: [] }),
});
export type TaxSummary = z.infer<typeof TaxSummarySchema>;

export const TaxRegimeSchema = z.object({
  key: z.string().default(''),
  label: z.string().default(''),
  description: z.string().default(''),
  ltcg_holding_months: z.number().default(24),
  stcg_section: z.string().default(''),
  ltcg_section: z.string().default(''),
  ltcg_rate_pct: z.string().default('0.125'),
  ltcg_exemption_inr: z.string().default('0'),
  stcg_is_flat: z.boolean().default(false),
  stcg_flat_rate_pct: z.string().nullable().catch(null).default(null),
  cess_pct: z.string().default('4'),
});
export type TaxRegime = z.infer<typeof TaxRegimeSchema>;

export const TaxProfileSchema = z.object({
  public_id: z.string().default(''),
  resident_status: z.string().default('resident'),
  tax_regime: z.string().default('new'),
  other_income: z.string().default('0'),
  slab_override_pct: z.string().nullable().catch(null).default(null),
  surcharge_override_pct: z.string().nullable().catch(null).default(null),
  cess_pct: z.string().default('4'),
  explicit_regime: z.string().nullable().catch(null).default(null),
  apply_carry_forward: z.boolean().default(true),
  fx_overrides: z.record(z.string(), z.string()).default({}),
  notes: z.string().nullable().catch(null).default(null),
});
export type TaxProfile = z.infer<typeof TaxProfileSchema>;

// ─── Portfolio report history (biweekly foundation report snapshots) ───────
// Mirrors backend app/investing/schemas.py PortfolioReportItem / PortfolioReportList.
// GET /investing/portfolio-reports   list, cursor-paginated, newest as_of first
// GET /investing/portfolio-reports/{public_id}   detail

export const ThemeWeightSchema = z.object({
  theme: z.string().default(''),
  weight: z.union([z.number(), z.string()]).default(0),
});
export type ThemeWeight = z.infer<typeof ThemeWeightSchema>;

export const HarvestCandidateSchema = z.object({
  symbol: z.string().default(''),
  quantity: z.union([z.number(), z.string()]).default(0),
  loss: z.union([z.number(), z.string()]).default(0),
  tax_saved: z.union([z.number(), z.string()]).default(0),
});
export type HarvestCandidate = z.infer<typeof HarvestCandidateSchema>;

// Backend: lrs_headroom_inr: str | None (string, not object)
export const LrsHeadroomSchema = z.object({
  lrs_headroom_inr: z.string().nullable().catch(null).default(null),
});
export type LrsHeadroom = z.infer<typeof LrsHeadroomSchema>;

export const PortfolioReportSchema = z.object({
  public_id: z.string().uuid(),
  as_of: z.string(), // ISO date
  run_id: z.string(),
  // Backend: theme_weights: dict[str, Any] (string-to-any mapping)
  theme_weights: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  // Backend: harvest_candidates: list[Any]
  harvest_candidates: z.array(z.unknown()).default([]),
  // Backend: lrs_headroom_inr: str | None (string, not object)
  lrs_headroom_inr: z.string().nullable().catch(null).default(null),
  // Backend: tax_buckets: dict[str, Any] (string-to-any mapping)
  tax_buckets: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string(), // ISO datetime
  scalars_json: z.record(z.string(), z.unknown()).nullish().default(null),
  foundation_json: z.record(z.string(), z.unknown()).nullish().default(null),
  actions_md: z.string().nullish().default(null),
});
export type PortfolioReport = z.infer<typeof PortfolioReportSchema>;

export const PortfolioReportListSchema = z.object({
  total: z.number().default(0),
  next_cursor: z.number().nullable().catch(null).default(null),
  items: z.array(PortfolioReportSchema).default([]),
});

export type PortfolioReportList = z.infer<typeof PortfolioReportListSchema>;

export const LookthroughCompanyRowSchema = z.object({
  company_id: z.string(),
  company_name: z.string(),
  company_ticker: z.string().nullable().catch(null).default(null),
  sector: z.string().nullable().catch(null).default(null),
  country_code: z.string().nullable().catch(null).default(null),
  direct_value: z.union([z.number(), z.string()]).default(0),
  lookthrough_value: z.union([z.number(), z.string()]).default(0),
  total_value: z.union([z.number(), z.string()]).default(0),
  pct: z.union([z.number(), z.string()]).default(0),
});
export type LookthroughCompanyRow = z.infer<typeof LookthroughCompanyRowSchema>;

export const LookthroughBucketRowSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.union([z.number(), z.string()]).default(0),
  pct: z.union([z.number(), z.string()]).default(0),
});
export type LookthroughBucketRow = z.infer<typeof LookthroughBucketRowSchema>;

export const LookthroughThemeRowSchema = z.object({
  theme: z.string(),
  holdings_count: z.number().default(0),
  value: z.union([z.number(), z.string()]).default(0),
  pct: z.union([z.number(), z.string()]).default(0),
});
export type LookthroughThemeRow = z.infer<typeof LookthroughThemeRowSchema>;

export const LookthroughExposureResponseSchema = z.object({
  as_of_date: z.string().default(''),
  currency: z.string().nullable().catch(null).default(null),
  analysis_status: z.string().default('complete'),
  group_by: z.string().nullable().catch(null).default(null),
  total_value: z.union([z.number(), z.string()]).default(0),
  itemised_value: z.union([z.number(), z.string()]).default(0),
  not_itemised_value: z.union([z.number(), z.string()]).default(0),
  not_itemised_pct: z.union([z.number(), z.string()]).default(0),
  by_company: z.array(LookthroughCompanyRowSchema).nullable().catch(null).default(null),
  by_sector: z.array(LookthroughBucketRowSchema).nullable().catch(null).default(null),
  by_country: z.array(LookthroughBucketRowSchema).nullable().catch(null).default(null),
  by_theme: z.array(LookthroughThemeRowSchema).nullable().catch(null).default(null),
  unthemed_value: z.union([z.number(), z.string()]).nullable().catch(null).default(null),
  fund_coverage: z.array(z.unknown()).default([]),
  warnings: z.array(z.string()).default([]),
  fx_as_of: z.string().nullable().catch(null).default(null),
  fx_rates_used: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
});
export type LookthroughExposureResponse = z.infer<typeof LookthroughExposureResponseSchema>;
