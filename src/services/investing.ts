import { z } from 'zod';
import api from './api';
import {
  CashBalanceSchema,
  CorporateActionSchema,
  DividendSchema,
  ExposureAnalyticsSchema,
  HoldingSchema,
  InstrumentSchema,
  InvestingOrderSchema,
  InvestingSummarySchema,
  LookthroughExposureResponseSchema,
  OverlapAnalyticsSchema,
  PaginatedCorporateActionsSchema,
  PaginatedDividendsSchema,
  PerformanceSummarySchema,
  PerformanceHistoryResponseSchema,
  PortfolioAllocationResponseSchema,
  DividendHistoryResponseSchema,
  ReferenceResolveResultSchema,
  ReturnMetricsResponseSchema,
  TaxProfileSchema,
  TaxRegimeSchema,
  TaxSummarySchema,
  PortfolioReportListSchema,
  PortfolioReportSchema,
} from '../types/investing';
import {
  SaleSimulationSchema,
  TaxDatesResponseSchema,
  TaxOpportunitiesResponseSchema,
} from '../types/taxPlanning';
import type {
  SaleSimulation,
  SimulateSaleRequest,
  TaxDatesResponse,
  TaxOpportunitiesResponse,
} from '../types/taxPlanning';
import type {
  CashBalance,
  CashBalanceCreate,
  CashBalanceUpdate,
  CorporateAction,
  CorporateActionCreate,
  Dividend,
  DividendCreate,
  DividendUpdate,
  ExposureAnalytics,
  Holding,
  HoldingUpdate,
  Instrument,
  InstrumentCreate,
  InstrumentUpdate,
  InstrumentType,
  InvestingOrder,
  InvestingOrderBulkCreate,
  InvestingOrderCreate,
  InvestingOrderUpdate,
  InvestingSummary,
  LookthroughExposureResponse,
  OrderType,
  OverlapAnalytics,
  PerformanceSummary,
  PerformanceHistoryResponse,
  PortfolioAllocationResponse,
  PortfolioReport,
  PortfolioReportList,
  DividendHistoryResponse,
  ReferenceResolveResult,
  ReturnMetricsResponse,
  TaxProfile,
  TaxRegime,
  TaxSummary,
} from '../types/investing';

// Schemas and types live in src/types/investing.ts (G4); re-exported here so
// existing `from '../services/investing'` imports keep working.
export * from '../types/investing';

const PaginatedOrdersSchema = z.object({
  items: z.array(InvestingOrderSchema).default([]),
  total: z.number().default(0),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
});

const PaginatedHoldingsSchema = z.object({
  items: z.array(HoldingSchema).default([]),
  total: z.number().default(0),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
});

const PaginatedCashBalancesSchema = z.object({
  items: z.array(CashBalanceSchema).default([]),
  total: z.number().default(0),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
});

// ─── Service Implementation ──────────────────────────────────────────────────

export const investingService = {
  getHoldings: async (
    limit: number = 50,
    offset: number = 0,
  ): Promise<z.infer<typeof PaginatedHoldingsSchema>> => {
    const response = await api.get('/investing/holdings', { params: { limit, offset } });
    return PaginatedHoldingsSchema.parse(response.data);
  },

  getAllHoldings: async (): Promise<z.infer<typeof HoldingSchema>[]> => {
    const pageSize = 200;
    const firstPage = await investingService.getHoldings(pageSize, 0);
    const items = [...firstPage.items];
    for (let offset = firstPage.items.length; offset < firstPage.total; offset += pageSize) {
      const page = await investingService.getHoldings(pageSize, offset);
      items.push(...page.items);
      if (page.items.length === 0) break;
    }
    return items;
  },

  updateHolding: async (publicId: string, data: HoldingUpdate): Promise<Holding> => {
    const response = await api.patch(`/investing/holdings/${publicId}`, data);
    return HoldingSchema.parse(response.data);
  },

  deleteHolding: async (publicId: string): Promise<void> => {
    await api.delete(`/investing/holdings/${publicId}`);
  },

  getCashBalances: async (
    limit: number = 50,
    offset: number = 0,
    accountId?: string,
  ): Promise<z.infer<typeof PaginatedCashBalancesSchema>> => {
    const response = await api.get('/investing/cash-balances', {
      params: { limit, offset, account_id: accountId || undefined },
    });
    return PaginatedCashBalancesSchema.parse(response.data);
  },

  createCashBalance: async (data: CashBalanceCreate): Promise<CashBalance> => {
    const response = await api.post('/investing/cash-balances', data);
    return CashBalanceSchema.parse(response.data);
  },

  updateCashBalance: async (publicId: string, data: CashBalanceUpdate): Promise<CashBalance> => {
    const response = await api.patch(`/investing/cash-balances/${publicId}`, data);
    return CashBalanceSchema.parse(response.data);
  },

  deleteCashBalance: async (publicId: string): Promise<void> => {
    await api.delete(`/investing/cash-balances/${publicId}`);
  },

  getDividends: async (
    limit: number = 50,
    offset: number = 0,
    accountId?: string,
  ): Promise<z.infer<typeof PaginatedDividendsSchema>> => {
    const response = await api.get('/investing/dividends', {
      params: { limit, offset, account_id: accountId || undefined },
    });
    return PaginatedDividendsSchema.parse(response.data);
  },

  createDividend: async (data: DividendCreate): Promise<Dividend> => {
    const response = await api.post('/investing/dividends', data);
    return DividendSchema.parse(response.data);
  },

  updateDividend: async (publicId: string, data: DividendUpdate): Promise<Dividend> => {
    const response = await api.patch(`/investing/dividends/${publicId}`, data);
    return DividendSchema.parse(response.data);
  },

  deleteDividend: async (publicId: string): Promise<void> => {
    await api.delete(`/investing/dividends/${publicId}`);
  },

  getCorporateActions: async (
    limit: number = 50,
    offset: number = 0,
    accountId?: string,
  ): Promise<z.infer<typeof PaginatedCorporateActionsSchema>> => {
    const response = await api.get('/investing/corporate-actions', {
      params: { limit, offset, account_id: accountId || undefined },
    });
    return PaginatedCorporateActionsSchema.parse(response.data);
  },

  createCorporateAction: async (data: CorporateActionCreate): Promise<CorporateAction> => {
    const response = await api.post('/investing/corporate-actions', data);
    return CorporateActionSchema.parse(response.data);
  },

  deleteCorporateAction: async (publicId: string): Promise<void> => {
    await api.delete(`/investing/corporate-actions/${publicId}`);
  },

  getSummary: async (): Promise<InvestingSummary> => {
    const response = await api.get('/investing/summary');
    return InvestingSummarySchema.parse(response.data);
  },

  getInstruments: async (): Promise<Instrument[]> => {
    const response = await api.get('/investing/instruments');
    return z.array(InstrumentSchema).default([]).parse(response.data);
  },

  createInstrument: async (data: InstrumentCreate): Promise<Instrument> => {
    const response = await api.post('/investing/instruments', data);
    return InstrumentSchema.parse(response.data);
  },

  updateInstrument: async (publicId: string, data: InstrumentUpdate): Promise<Instrument> => {
    const response = await api.patch(`/investing/instruments/${publicId}`, data);
    return InstrumentSchema.parse(response.data);
  },

  resolveReference: async (params: {
    isin?: string;
    ticker?: string;
    exchange?: string;
    type?: InstrumentType;
  }): Promise<ReferenceResolveResult> => {
    const response = await api.get('/investing/reference/resolve', {
      params: {
        isin: params.isin || undefined,
        ticker: params.ticker || undefined,
        exchange: params.exchange || undefined,
        type: params.type || undefined,
      },
    });
    return ReferenceResolveResultSchema.parse(response.data);
  },

  getExposureAnalytics: async (asOf: string): Promise<ExposureAnalytics> => {
    const response = await api.get('/investing/analytics/exposure', { params: { as_of: asOf } });
    return ExposureAnalyticsSchema.parse(response.data);
  },

  getLookthroughExposure: async (
    asOf?: string,
    groupBy?: 'company' | 'sector' | 'country' | 'theme',
  ): Promise<LookthroughExposureResponse> => {
    const response = await api.get('/investing/analytics/lookthrough-exposure', {
      params: { as_of: asOf, group_by: groupBy },
    });
    return LookthroughExposureResponseSchema.parse(response.data);
  },

  getOverlapAnalytics: async (asOf: string): Promise<OverlapAnalytics> => {
    const response = await api.get('/investing/analytics/overlap', { params: { as_of: asOf } });
    return OverlapAnalyticsSchema.parse(response.data);
  },

  getPerformanceSummary: async (): Promise<PerformanceSummary> => {
    const response = await api.get('/investing/performance/summary');
    return PerformanceSummarySchema.parse(response.data);
  },

  getReturnMetrics: async (): Promise<ReturnMetricsResponse> => {
    const response = await api.get('/investing/performance/returns');
    return ReturnMetricsResponseSchema.parse(response.data);
  },

  getPerformanceHistory: async (params?: {
    account_id?: string;
    from?: string;
    to?: string;
  }): Promise<PerformanceHistoryResponse> => {
    const response = await api.get('/investing/performance/history', { params });
    return PerformanceHistoryResponseSchema.parse(response.data);
  },

  getAllocationAnalytics: async (
    asOf?: string,
    lookthrough?: boolean,
  ): Promise<PortfolioAllocationResponse> => {
    const response = await api.get('/investing/analytics/allocation', {
      params: { as_of: asOf, lookthrough },
    });
    return PortfolioAllocationResponseSchema.parse(response.data);
  },

  getDividendHistory: async (): Promise<DividendHistoryResponse> => {
    const response = await api.get('/investing/dividends/history');
    return DividendHistoryResponseSchema.parse(response.data);
  },

  // ── Capital gains tax (spec-099) ─────────────────────────────────────────

  getTaxSummary: async (fy?: string, accountId?: string | null): Promise<TaxSummary> => {
    const response = await api.get('/investing/tax/summary', {
      params: { fy: fy ?? undefined, account_id: accountId ?? undefined },
    });
    return TaxSummarySchema.parse(response.data);
  },

  // ── Tax planning (spec-113 §5.4): ways to pay less, dates, before you sell ──

  getTaxOpportunities: async (limit?: number): Promise<TaxOpportunitiesResponse> => {
    const response = await api.get('/investing/tax/opportunities', {
      params: { limit: limit ?? undefined },
    });
    return TaxOpportunitiesResponseSchema.parse(response.data);
  },

  getTaxDates: async (horizonDays?: number): Promise<TaxDatesResponse> => {
    const response = await api.get('/investing/tax/dates', {
      params: { horizon_days: horizonDays ?? undefined },
    });
    return TaxDatesResponseSchema.parse(response.data);
  },

  simulateSale: async (request: SimulateSaleRequest): Promise<SaleSimulation> => {
    const response = await api.post('/investing/tax/simulate-sale', request);
    return SaleSimulationSchema.parse(response.data);
  },

  getTaxRegimes: async (): Promise<TaxRegime[]> => {
    const response = await api.get('/investing/tax/regimes');
    return z.array(TaxRegimeSchema).default([]).parse(response.data);
  },

  getTaxProfile: async (): Promise<TaxProfile> => {
    const response = await api.get('/investing/tax/profile');
    return TaxProfileSchema.parse(response.data);
  },

  updateTaxProfile: async (data: {
    resident_status?: string;
    tax_regime?: string;
    other_income?: string;
    slab_override_pct?: string | null;
    surcharge_override_pct?: string | null;
    cess_pct?: string;
    explicit_regime?: string | null;
    apply_carry_forward?: boolean;
    fx_overrides?: Record<string, string>;
    notes?: string | null;
  }): Promise<TaxProfile> => {
    const response = await api.patch('/investing/tax/profile', data);
    return TaxProfileSchema.parse(response.data);
  },

  placeOrder: async (data: InvestingOrderCreate): Promise<InvestingOrder> => {
    const response = await api.post('/investing/orders', data);
    return InvestingOrderSchema.parse(response.data);
  },

  getOrders: async (
    limit: number = 50,
    offset: number = 0,
    filters?: {
      symbol?: string;
      order_type?: OrderType;
      search?: string;
      account_id?: string;
      sort_by?: 'occurred_at' | 'symbol';
      sort_dir?: 'asc' | 'desc';
    },
  ): Promise<z.infer<typeof PaginatedOrdersSchema>> => {
    const response = await api.get('/investing/orders', {
      params: { limit, offset, ...filters },
    });
    return PaginatedOrdersSchema.parse(response.data);
  },

  getAllOrders: async (filters?: {
    symbol?: string;
    order_type?: OrderType;
    search?: string;
    account_id?: string;
  }): Promise<z.infer<typeof PaginatedOrdersSchema>> => {
    const pageSize = 200;
    const firstPage = await investingService.getOrders(pageSize, 0, filters);
    const items = [...firstPage.items];
    for (let offset = firstPage.items.length; offset < firstPage.total; offset += pageSize) {
      const page = await investingService.getOrders(pageSize, offset, filters);
      items.push(...page.items);
      if (page.items.length === 0) break;
    }
    return { ...firstPage, items };
  },

  getOrder: async (publicId: string): Promise<InvestingOrder> => {
    const response = await api.get(`/investing/orders/${publicId}`);
    return InvestingOrderSchema.parse(response.data);
  },

  deleteOrder: async (publicId: string): Promise<void> => {
    await api.delete(`/investing/orders/${publicId}`);
  },

  updateOrder: async (publicId: string, data: InvestingOrderUpdate): Promise<InvestingOrder> => {
    const response = await api.patch(`/investing/orders/${publicId}`, data);
    return InvestingOrderSchema.parse(response.data);
  },

  getOrdersForHolding: async (symbol: string, accountId: string): Promise<InvestingOrder[]> => {
    const response = await api.get(`/investing/orders/by-holding/${symbol}`, {
      params: { account_id: accountId },
    });
    return z.array(InvestingOrderSchema).default([]).parse(response.data);
  },

  getPortfolioReports: async (
    workspacePublicId: string,
    fromDate?: string,
    toDate?: string,
    limit: number = 50,
    cursor?: string | number | null,
  ): Promise<PortfolioReportList> => {
    const response = await api.get('/investing/portfolio-reports', {
      params: {
        workspace_public_id: workspacePublicId,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        limit,
        cursor: cursor || undefined,
      },
    });
    return PortfolioReportListSchema.parse(response.data);
  },

  getPortfolioReport: async (
    publicId: string,
    include_payload?: boolean,
  ): Promise<PortfolioReport> => {
    const response = await api.get(`/investing/portfolio-reports/${publicId}`, {
      params: { include_payload: include_payload || undefined },
    });
    return PortfolioReportSchema.parse(response.data);
  },

  bulkImportOrders: async (data: InvestingOrderBulkCreate): Promise<InvestingOrder[]> => {
    const response = await api.post('/investing/orders/bulk', data);
    return z.array(InvestingOrderSchema).default([]).parse(response.data);
  },
};
