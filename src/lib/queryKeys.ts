/**
 * Central registry of TanStack Query key builders.
 *
 * All keys are `['module', 'resource', ...params]` so a mutation can
 * prefix-invalidate an entire module (`queryKeys.spending.all`) instead of
 * listing every resource key by hand, and so two unrelated features never
 * accidentally share a cache prefix (e.g. spending categories vs.
 * MasterConfigPage categories).
 *
 * `investing`, `finance`, `dashboard`, and `exports` already used this
 * shape before this file existed — they're included here for a single
 * import source, but their key *values* are unchanged.
 */
export const queryKeys = {
  // ── Todo ──────────────────────────────────────────────────────────────────
  todo: {
    all: ['todo'] as const,
    list: <T extends unknown[]>(...params: T) => ['todo', 'list', ...params] as const,
    recurring: <T extends unknown[]>(...params: T) => ['todo', 'recurring', ...params] as const,
  },

  // ── Health ────────────────────────────────────────────────────────────────
  health: {
    all: ['health'] as const,
    medications: <T extends unknown[]>(...params: T) =>
      ['health', 'medications', ...params] as const,
    schedule: <T extends unknown[]>(...params: T) => ['health', 'schedule', ...params] as const,
    overdue: <T extends unknown[]>(...params: T) => ['health', 'overdue', ...params] as const,
    weight: <T extends unknown[]>(...params: T) => ['health', 'weight', ...params] as const,
    weightTrend: <T extends unknown[]>(...params: T) =>
      ['health', 'weight-trend', ...params] as const,
    metrics: <T extends unknown[]>(...params: T) => ['health', 'metrics', ...params] as const,
    series: <T extends unknown[]>(...params: T) => ['health', 'series', ...params] as const,
    records: <T extends unknown[]>(...params: T) => ['health', 'records', ...params] as const,
    record: <T extends unknown[]>(...params: T) => ['health', 'record', ...params] as const,
  },

  // ── Spending ──────────────────────────────────────────────────────────────
  // Previously bare keys: ['categories'], ['transactions', ...], ['budgets', ...],
  // ['recurring', ...], ['transactions-summary', ...].
  // Migrated to module-prefixed form to prevent cross-page cache collisions
  // (MasterConfigPage used ['categories'] as a prefix that leaked into
  // SpendingPage's cache — both are now scoped independently).
  spending: {
    all: ['spending'] as const,
    categories: <T extends unknown[]>(...params: T) =>
      ['spending', 'categories', ...params] as const,
    categoryGroups: <T extends unknown[]>(...params: T) =>
      ['spending', 'category-groups', ...params] as const,
    tags: <T extends unknown[]>(...params: T) => ['spending', 'tags', ...params] as const,
    transactions: <T extends unknown[]>(...params: T) =>
      ['spending', 'transactions', ...params] as const,
    summary: <T extends unknown[]>(...params: T) => ['spending', 'summary', ...params] as const,
    budgets: ({
      month,
      limit,
      offset,
    }: {
      month?: string;
      limit?: number;
      offset?: number;
    } = {}) => ['spending', 'budgets', month, limit, offset] as const,
    recurring: ({
      limit,
      offset,
    }: {
      limit?: number;
      offset?: number;
    } = {}) => ['spending', 'recurring', limit, offset] as const,
    kpis: <T extends unknown[]>(...params: T) => ['spending', 'kpis', ...params] as const,
    // These used to be bare siblings ('spending-trends', 'spending-breakdown',
    // 'spending-savings-rate', 'spend-pacing'). A sibling string is NOT a
    // child of ['spending'] in TanStack Query's prefix match, so
    // invalidating queryKeys.spending.all never reached them and the
    // analytics cards kept showing pre-mutation numbers.
    trends: <T extends unknown[]>(...params: T) => ['spending', 'trends', ...params] as const,
    breakdown: <T extends unknown[]>(...params: T) => ['spending', 'breakdown', ...params] as const,
    savingsRate: <T extends unknown[]>(...params: T) =>
      ['spending', 'savings-rate', ...params] as const,
    pacing: <T extends unknown[]>(...params: T) => ['spending', 'pacing', ...params] as const,
  },

  // ── Notifications ──────────────────────────────────────────────────────────
  notifications: {
    all: ['notifications'] as const,
    list: <T extends unknown[]>(...params: T) => ['notifications', 'list', ...params] as const,
    preferences: () => ['notifications', 'preferences'] as const,
    pushSubscriptions: () => ['notifications', 'push-subscriptions'] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
  },

  auth: {
    all: ['auth'] as const,
    mcpConnections: () => ['auth', 'mcp-connections'] as const,
  },

  // ── Net Worth ──────────────────────────────────────────────────────────────
  netWorth: {
    all: ['net-worth'] as const,
    summary: () => ['net-worth'] as const,
    history: <T extends unknown[]>(...params: T) => ['net-worth', 'history', ...params] as const,
    userPoints: () => ['net-worth', 'user-points'] as const,
    userFxRates: () => ['net-worth', 'user-fx-rates'] as const,
  },

  // ── Dashboard ──────────────────────────────────────────────────────────────
  dashboard: {
    all: ['dashboard'] as const,
    summary: () => ['dashboard', 'summary'] as const,
    insights: () => ['dashboard', 'insights'] as const,
    briefing: () => ['dashboard', 'briefing'] as const,
  },

  // ── Summaries ──────────────────────────────────────────────────────────────
  summaries: {
    all: ['summaries'] as const,
    weeklyLatest: () => ['summaries', 'weekly', 'latest'] as const,
  },

  // ── Exports ────────────────────────────────────────────────────────────────
  exports: {
    all: ['exports'] as const,
  },

  // ── Imports ────────────────────────────────────────────────────────────────
  imports: {
    all: ['imports'] as const,
  },

  // ── Investing ──────────────────────────────────────────────────────────────
  // Centralized here for single import source.
  investing: {
    all: ['investing'] as const,
    summary: () => ['investing', 'summary'] as const,
    performance: {
      summary: () => ['investing', 'performance', 'summary'] as const,
      returns: () => ['investing', 'performance', 'returns'] as const,
    },
    holdings: () => ['investing', 'holdings'] as const,
    allHoldings: () => ['investing', 'holdings', 'all-pages'] as const,
    instruments: () => ['investing', 'instruments'] as const,
    orders: <T extends unknown[]>(...params: T) => ['investing', 'orders', ...params] as const,
    ordersByHolding: (symbol?: string, accountId?: string | null) =>
      ['investing', 'orders', 'by-holding', symbol, accountId] as const,
    cashBalances: <T extends unknown[]>(...params: T) =>
      ['investing', 'cash-balances', ...params] as const,
    dividends: <T extends unknown[]>(...params: T) =>
      ['investing', 'dividends', ...params] as const,
    corporateActions: <T extends unknown[]>(...params: T) =>
      ['investing', 'corporate-actions', ...params] as const,
    exposure: (asOf: string) => ['investing', 'analytics', 'exposure', asOf] as const,
    lookthroughExposure: (asOf?: string, groupBy?: string) =>
      ['investing', 'analytics', 'lookthrough-exposure', asOf ?? null, groupBy ?? null] as const,
    tax: {
      summary: (fy?: string) => ['investing', 'tax', 'summary', fy ?? null] as const,
      regimes: () => ['investing', 'tax', 'regimes'] as const,
      profile: () => ['investing', 'tax', 'profile'] as const,
      opportunities: () => ['investing', 'tax', 'opportunities'] as const,
      dates: (horizonDays?: number) => ['investing', 'tax', 'dates', horizonDays ?? null] as const,
      simulation: (params: object) => ['investing', 'tax', 'simulation', params] as const,
    },
    overlap: (asOf: string) => ['investing', 'analytics', 'overlap', asOf] as const,
    portfolioReports: {
      list: ({
        workspaceId,
        limit,
        offset,
        from_date,
        to_date,
        include_payload,
      }: {
        workspaceId?: string;
        limit?: number;
        offset?: number;
        from_date?: string;
        to_date?: string;
        include_payload?: boolean;
      } = {}) =>
        [
          'investing',
          'portfolio-reports',
          'list',
          workspaceId,
          limit,
          offset,
          from_date,
          to_date,
          include_payload,
        ] as const,
      detail: (publicId: string) => ['investing', 'portfolio-reports', 'detail', publicId] as const,
    },
    // These used to be bare siblings ('investing-dividend-history',
    // 'investing-performance-history', 'investing-allocation'), so
    // invalidating queryKeys.investing.all never reached them.
    dividendHistory: <T extends unknown[]>(...params: T) =>
      ['investing', 'dividend-history', ...params] as const,
    performanceHistory: <T extends unknown[]>(...params: T) =>
      ['investing', 'performance-history', ...params] as const,
    allocation: (asOf?: string, lookthrough?: boolean) =>
      ['investing', 'allocation', asOf, lookthrough] as const,
  },

  // ── Finance ────────────────────────────────────────────────────────────────
  // Centralized for single import source.
  finance: {
    all: ['finance'] as const,
    accounts: <T extends unknown[]>(...params: T) => ['finance', 'accounts', ...params] as const,
    currencies: <T extends unknown[]>(...params: T) =>
      ['finance', 'currencies', ...params] as const,
    settings: <T extends unknown[]>(...params: T) => ['finance', 'settings', ...params] as const,
    transfers: <T extends unknown[]>(...params: T) => ['finance', 'transfers', ...params] as const,
    activityFeed: <T extends unknown[]>(...params: T) =>
      ['finance', 'activity-feed', ...params] as const,
    periodChange: (period: string) => ['finance', 'period-change', period] as const,
    lrs: (fy?: string) => ['finance', 'lrs', fy ?? null] as const,
    reconciliation: <T extends unknown[]>(...params: T) =>
      ['finance', 'reconciliation', ...params] as const,
  },

  // ── Master Config (scoped variants to avoid cross-page collisions) ──────────
  masterConfig: {
    categories: () => ['categories', 'master-config'] as const,
    categoryGroups: () => ['category-groups', 'master-config'] as const,
  },
} as const;

/**
 * Uniform cascading invalidation presets.
 * Ensures that whenever a mutation occurs in any module, all downstream
 * dependencies across Money Flow, Net Worth, Spending, Investing, and Dashboard
 * are proactively and automatically invalidated.
 */
export const mutationInvalidations = {
  // Any spending transaction or batch import mutation
  transaction: [
    queryKeys.spending.all,
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.dashboard.all,
    queryKeys.summaries.all,
  ],
  // Any capital movement/transfer between accounts
  transfer: [
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.spending.all,
    queryKeys.investing.all,
    queryKeys.dashboard.all,
  ],
  // Any investment trade/order
  order: [
    queryKeys.investing.all,
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.dashboard.all,
  ],
  // Any dividend payment recorded or updated
  dividend: [
    queryKeys.investing.all,
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.dashboard.all,
  ],
  // Any account creation, update, or deactivation
  account: [
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.spending.all,
    queryKeys.investing.all,
    queryKeys.dashboard.all,
  ],
  // Any holding price edit or corporate action
  holding: [
    queryKeys.investing.all,
    queryKeys.finance.all,
    queryKeys.netWorth.all,
    queryKeys.dashboard.all,
  ],
  // Any budget or spending category change
  budget: [queryKeys.spending.all, queryKeys.dashboard.all],
  // Any bulk import commit or revert
  importBatch: [
    queryKeys.imports.all,
    queryKeys.spending.all,
    queryKeys.finance.all,
    queryKeys.investing.all,
    queryKeys.netWorth.all,
    queryKeys.dashboard.all,
    queryKeys.summaries.all,
  ],
} as const;
