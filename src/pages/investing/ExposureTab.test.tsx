import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { ExposureTab } from './ExposureTab';
import { server } from '../../test/setup';
import { useWorkspaceStore } from '../../store/workspaceStore';

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const renderTab = () => {
  useWorkspaceStore.getState().setActiveWorkspaceId('ws-1');
  return render(
    <MemoryRouter>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <ExposureTab currencyDisplayPreference="symbol" />
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

const exposure = (overrides: Record<string, unknown> = {}) => ({
  as_of_date: '2026-11-28',
  analysis_status: 'complete',
  currency: 'INR',
  fx_as_of: null,
  fx_rates_used: {},
  snapshot_coverage: '0.9',
  staleness_days: null,
  warnings: [],
  display_threshold_pct: '0.5',
  hidden_exposure_count: 0,
  exposure: [],
  total_direct_exposure: '1310000',
  total_lookthrough_exposure: '2750000',
  ...overrides,
});

const serve = ({
  exposureBody = exposure(),
  byTheme = [
    { theme: 'semis_ai', holdings_count: 1, value: '1375000.00', pct: '50.00' },
    { theme: 'gold', holdings_count: 1, value: '935000.00', pct: '34.00' },
  ],
  byCountry = [
    { key: 'IN', label: 'IN', value: '1650000.00', pct: '60.00' },
    { key: 'US', label: 'US', value: '1100000.00', pct: '40.00' },
  ],
  byCompany = [],
  unthemedValue = '440000.00',
  totalValue = '2750000.00',
  onPortfolioReportsRequested,
  onLookthroughRequested,
}: {
  exposureBody?: Record<string, unknown>;
  byTheme?: Array<{ theme: string; holdings_count: number; value: string; pct: string }>;
  byCountry?: Array<{ key: string; label: string; value: string; pct: string }>;
  byCompany?: Array<{
    company_id: string;
    company_name: string;
    company_ticker: string | null;
    sector: string | null;
    country_code: string | null;
    direct_value: string;
    lookthrough_value: string;
    total_value: string;
    pct: string;
  }>;
  unthemedValue?: string;
  totalValue?: string;
  onPortfolioReportsRequested?: () => void;
  onLookthroughRequested?: (asOf: string | null) => void;
} = {}) => {
  server.use(
    http.get('*/v1/platform/workspaces/', () =>
      HttpResponse.json({
        items: [
          { public_id: 'ws-1', name: 'Default', description: null, is_active: true, role: 'owner' },
        ],
      }),
    ),
    http.get('*/v1/investing/analytics/exposure', () => HttpResponse.json(exposureBody)),
    http.get('*/v1/investing/analytics/overlap', () =>
      HttpResponse.json({
        as_of_date: '2026-11-28',
        analysis_status: 'complete',
        currency: 'INR',
        fx_as_of: null,
        fx_rates_used: {},
        snapshot_coverage: '0.9',
        warnings: [],
        display_threshold_pct: '0.5',
        hidden_overlap_count: 0,
        top_5_concentration_pct: '0.2',
        top_10_concentration_pct: '0.3',
        duplicate_exposure_index: '0.1',
        overlaps: [],
      }),
    ),
    http.get('*/v1/investing/analytics/allocation', () =>
      HttpResponse.json({
        as_of_date: '2026-11-28',
        currency: 'INR',
        total_portfolio_value: '0.00',
        holdings_value: '0.00',
        cash_value: '0.00',
        asset_classes: [],
        sectors: [],
      }),
    ),
    http.get('*/v1/investing/analytics/lookthrough-exposure', ({ request }) => {
      const url = new URL(request.url);
      onLookthroughRequested?.(url.searchParams.get('as_of'));
      return HttpResponse.json({
        as_of_date: url.searchParams.get('as_of') || '2026-11-28',
        currency: 'INR',
        analysis_status: 'complete',
        group_by: null,
        total_value: totalValue,
        itemised_value: totalValue,
        not_itemised_value: '0.00',
        not_itemised_pct: '0.00',
        by_company: byCompany,
        by_sector: [],
        by_country: byCountry,
        by_theme: byTheme,
        unthemed_value: unthemedValue,
        fund_coverage: [],
        warnings: [],
        fx_as_of: null,
        fx_rates_used: {},
      });
    }),
    http.get('*/v1/investing/portfolio-reports', () => {
      onPortfolioReportsRequested?.();
      return HttpResponse.json({ total: 0, next_cursor: null, items: [] });
    }),
    http.get('*/v1/finance/settings/user', () =>
      HttpResponse.json({
        reporting_currency_override_code: null,
        currency_display_preference_override: null,
        workspace_reporting_currency_code: 'INR',
        workspace_currency_display_preference: 'symbol',
        effective_reporting_currency_code: 'INR',
        effective_currency_display_preference: 'symbol',
        effective_locale: 'en-IN',
        effective_decimal_places: 2,
        updated_at: '2026-05-24T00:00:00Z',
      }),
    ),
  );
};

describe('ExposureTab', () => {
  it('says what the two totals are in plain words, with the direct share inside the whole', async () => {
    serve();
    renderTab();

    const summary = await screen.findByTestId('investing-exposure-summary');
    await waitFor(() => expect(summary).toHaveTextContent('Whole portfolio, seen through funds'));
    expect(summary).toHaveTextContent('of which stocks you hold directly');
    expect(screen.getByTestId('investing-total-lookthrough')).toHaveTextContent('27,50,000');
    expect(screen.getByTestId('investing-total-direct')).toHaveTextContent('13,10,000');
  });

  it('shows a dash, not a zero amount, when there are no direct holdings', async () => {
    serve({ exposureBody: exposure({ total_direct_exposure: '0' }) });
    renderTab();

    await waitFor(() =>
      expect(screen.getByTestId('investing-total-lookthrough')).toHaveTextContent('27,50,000'),
    );
    expect(screen.getByTestId('investing-total-direct')).toHaveTextContent('—');
  });

  it('labels exposure coverage as incomplete when holdings lack price or FX data', async () => {
    serve({
      exposureBody: exposure({
        valuation_status: 'partial',
        eligible_holding_count: 2,
        valued_holding_count: 1,
        warnings: ['No market price for ACME on or before 2026-12-31'],
      }),
    });
    renderTab();

    expect(await screen.findByTestId('investing-valuation-incomplete')).toHaveTextContent(
      'Valuation incomplete',
    );
    expect(screen.getByTestId('analytics-warnings-summary')).toHaveTextContent('1 data warning');
  });

  it('shows valuation and FX provenance separately from the selected analysis date', async () => {
    serve({
      exposureBody: exposure({
        as_of_date: '2026-11-28',
        oldest_price_as_of: '2026-11-25',
        fx_as_of: null,
      }),
    });
    renderTab();

    expect(await screen.findByText(/Oldest price used 2026-11-25/)).toHaveTextContent(
      'Analysis date 2026-11-28 · Oldest price used 2026-11-25 · FX date unavailable',
    );
  });

  it('collapses duplicate data warnings into one line with the list behind it', async () => {
    serve({
      exposureBody: exposure({
        warnings: ['Fund A has no snapshot', 'Fund A has no snapshot', 'Fund B is stale'],
      }),
    });
    renderTab();

    const line = await screen.findByTestId('analytics-warnings-summary');
    expect(line).toHaveTextContent('2 data warnings — view');
    const items = within(line).getAllByTestId('analytics-warning-item');
    expect(items.map((li) => li.textContent)).toEqual([
      'Fund A has no snapshot',
      'Fund B is stale',
    ]);
  });

  it('shows no warning line when the data is clean', async () => {
    serve();
    renderTab();
    await screen.findByTestId('investing-exposure-summary');
    expect(screen.queryByTestId('analytics-warnings-summary')).not.toBeInTheDocument();
  });

  it('shows live themes and country split without fetching portfolio reports', async () => {
    let reportCalled = false;
    let lookthroughAsOf: string | null = null;
    serve({
      onPortfolioReportsRequested: () => {
        reportCalled = true;
      },
      onLookthroughRequested: (asOf) => {
        lookthroughAsOf = asOf;
      },
    });
    renderTab();

    const themeCard = await screen.findByTestId('theme-split-card');
    expect(within(themeCard).getAllByText('Semis & AI').length).toBeGreaterThan(0);
    expect(within(themeCard).queryByText('semis_ai')).not.toBeInTheDocument();
    expect(within(themeCard).getByTestId('theme-untagged')).toHaveTextContent('4,40,000');

    const countryCard = await screen.findByTestId('country-split-card');
    expect(within(countryCard).getByText('India')).toBeInTheDocument();
    expect(within(countryCard).getByText('United States')).toBeInTheDocument();
    expect(lookthroughAsOf).toBeTruthy();
    expect(reportCalled).toBe(false);
  });

  it('shows empty theme card when no live theme tags exist', async () => {
    serve({ byTheme: [], unthemedValue: '2750000.00' });
    renderTab();
    const themeCard = await screen.findByTestId('theme-split-card');
    expect(within(themeCard).getByText(/No theme tags assigned/i)).toBeInTheDocument();
  });

  it('no longer carries the report cards that copy LifeStack numbers, or instrument admin', async () => {
    serve();
    renderTab();
    await screen.findByTestId('investing-exposure-summary');

    expect(screen.queryByTestId('portfolio-report-cards')).not.toBeInTheDocument();
    expect(screen.queryByText(/Create Instrument/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Seed Constituents/)).not.toBeInTheDocument();
    expect(screen.getByTestId('exposure-settings-link')).toHaveAttribute(
      'href',
      '/settings/instruments',
    );
  });

  it('scopes the coverage and status labels to look-through decomposition (#183)', async () => {
    serve();
    renderTab();

    expect(
      await screen.findByText(/Look-through coverage \(valued positions\):/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Decomposition status:/)).toBeInTheDocument();
    expect(screen.queryByText(/^Coverage:/)).not.toBeInTheDocument();
  });

  it('explains Theme vs Sector via info popover and opens company popup with Settings edit link', async () => {
    serve({
      exposureBody: exposure({
        exposure: [
          {
            company_id: 'co-nvda',
            company_name: 'NVIDIA Corporation',
            company_ticker: 'NVDA',
            direct_exposure: '500000.00',
            lookthrough_exposure: '850000.00',
          },
        ],
      }),
      byCompany: [
        {
          company_id: 'co-nvda',
          company_name: 'NVIDIA Corporation',
          company_ticker: 'NVDA',
          sector: 'Information Technology',
          country_code: 'US',
          direct_value: '500000.00',
          lookthrough_value: '350000.00',
          total_value: '850000.00',
          pct: '30.91',
        },
      ],
    });
    renderTab();

    const themeInfoBtn = await screen.findByTestId('theme-split-info-trigger');
    fireEvent.click(themeInfoBtn);
    expect(await screen.findByText('Theme Split vs Sectors')).toBeInTheDocument();
    expect(screen.getByText(/custom thesis tags on holdings/i)).toBeInTheDocument();

    const companyTrigger = await screen.findByTestId('exposure-company-trigger-co-nvda');
    fireEvent.click(companyTrigger);

    const popover = await screen.findByTestId('exposure-company-popover-co-nvda');
    expect(within(popover).getByText('NVIDIA Corporation')).toBeInTheDocument();
    expect(within(popover).getByText('Information Technology')).toBeInTheDocument();
    expect(within(popover).getByText('United States')).toBeInTheDocument();
    expect(within(popover).getByTestId('exposure-company-settings-link-co-nvda')).toHaveAttribute(
      'href',
      '/settings/instruments?q=NVDA',
    );
  });
});
