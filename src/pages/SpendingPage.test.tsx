import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/toast';
import { MemoryRouter, useLocation } from 'react-router';
import { http, HttpResponse } from 'msw';
import { vi } from 'vitest';

import { SpendingPage } from './SpendingPage';
import { server } from '../test/setup';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="route-location">{`${location.pathname}${location.search}`}</output>;
};

const selectDropdownOption = async (testId: string, optionName: string) => {
  fireEvent.click(screen.getByTestId(testId));
  fireEvent.click(await screen.findByRole('option', { name: optionName }));
};

const renderWithQuery = (ui: React.ReactNode, initialEntry = '/spending') => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
};

const CATEGORY = {
  public_id: 'cat-food-id',
  name: 'Food',
  is_system: false,
  color: '#22c55e',
  icon: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const ACCOUNT = {
  public_id: 'acc-wallet-id',
  name: 'My Wallet',
  account_type: 'wallet' as const,
  default_currency_code: 'USD',
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const USER_SETTINGS = {
  reporting_currency_override_code: null,
  currency_display_preference_override: null,
  workspace_reporting_currency_code: 'USD',
  workspace_currency_display_preference: 'symbol',
  effective_reporting_currency_code: 'USD',
  effective_currency_display_preference: 'symbol',
  effective_locale: 'en-US',
  effective_decimal_places: 2,
  updated_at: '2026-01-01T00:00:00Z',
};

const WORKSPACE_SETTINGS = {
  reporting_currency_code: 'USD',
  currency_display_preference: 'symbol',
  lookthrough_min_weight_pct: '0.5',
  default_spending_account_id: null,
  updated_at: '2026-01-01T00:00:00Z',
};

const EMPTY_PAGE = { items: [], total: 0, limit: 50, offset: 0 };
const EMPTY_SUMMARY = { income_total: 0, expense_total: 0, net_total: 0, category_totals: [] };

const baseHandlers = [
  http.get('*/v1/spending/categories', () =>
    HttpResponse.json({ items: [CATEGORY], total: 1, limit: 200, offset: 0 }),
  ),
  http.get('*/v1/spending/tags', () => HttpResponse.json(EMPTY_PAGE)),
  http.get('*/v1/spending/category-groups', () => HttpResponse.json(EMPTY_PAGE)),
  http.get('*/v1/spending/analytics/tag-breakdown', () =>
    HttpResponse.json({
      from: '2026-01-01',
      to: '2026-01-31',
      type: 'expense',
      total: 0,
      tags: [],
    }),
  ),
  http.get('*/v1/finance/accounts', () =>
    HttpResponse.json({ items: [ACCOUNT], total: 1, limit: 200, offset: 0 }),
  ),
  http.get('*/v1/spending/transactions/summary', () => HttpResponse.json(EMPTY_SUMMARY)),
  http.get('*/v1/spending/budgets', () => HttpResponse.json(EMPTY_PAGE)),
  http.get('*/v1/spending/budgets/month-status', () =>
    HttpResponse.json({
      month: '2026-11',
      as_of: '2026-11-28',
      overall: null,
      lines: [],
      covered_spend: '0.00',
      covered_limit: '0.00',
      uncovered_spend: '0.00',
      used_pct: null,
      breached_count: 0,
      total_spend: '0.00',
    }),
  ),
  http.get('*/v1/spending/recurring', () => HttpResponse.json(EMPTY_PAGE)),
  http.get('*/v1/finance/settings/user', () => HttpResponse.json(USER_SETTINGS)),
  http.get('*/v1/finance/settings', () => HttpResponse.json(WORKSPACE_SETTINGS)),
  http.get('*/v1/spending/kpis', () => HttpResponse.json(EMPTY_PAGE)),
  http.get('*/v1/spending/analytics/pacing', () =>
    HttpResponse.json({
      month: '2026-10',
      total_budget: '0.00',
      total_spent: '0.00',
      remaining: '0.00',
      daily_burn_rate: '0.00',
      projected_total: '0.00',
      fixed_burn_spent: '0.00',
      discretionary_spent: '0.00',
      days_remaining: 20,
      days_elapsed: 10,
      total_days: 30,
      daily_spend: [],
      category_pacing: [],
    }),
  ),
  http.get('*/v1/spending/analytics/breakdown', () =>
    HttpResponse.json({
      from: '2026-10-01',
      to: '2026-10-31',
      type: 'expense',
      total: '0.00',
      categories: [],
    }),
  ),
  http.get('*/v1/spending/analytics/trends', () =>
    HttpResponse.json({ from: '2026-04-01', to: '2026-10-01', points: [] }),
  ),
  http.get('*/v1/spending/analytics/savings-rate', () =>
    HttpResponse.json({ from: '2026-04-01', to: '2026-10-01', points: [] }),
  ),
];

describe('SpendingPage', () => {
  beforeEach(() => {
    server.use(...baseHandlers);
  });

  it('redirects root /spending to canonical /spending/recurring route', async () => {
    renderWithQuery(
      <>
        <LocationProbe />
        <SpendingPage />
      </>,
      '/spending',
    );

    await waitFor(() => {
      expect(screen.getByTestId('route-location')).toHaveTextContent('/spending/recurring');
    });
  });

  it('redirects legacy /spending/transactions to /money', async () => {
    renderWithQuery(
      <>
        <LocationProbe />
        <SpendingPage />
      </>,
      '/spending/transactions',
    );

    await waitFor(() => {
      expect(screen.getByTestId('route-location')).toHaveTextContent('/money');
    });
  });

  it('renders page hero and summary KPI cards', async () => {
    server.use(
      http.get('*/v1/spending/transactions/summary', () =>
        HttpResponse.json({
          income_total: 5000,
          expense_total: 1250,
          net_total: 3750,
          category_totals: [{ category_id: CATEGORY.public_id, total_amount: 1250 }],
        }),
      ),
      http.get('*/v1/spending/recurring', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'rec-1',
              category_id: CATEGORY.public_id,
              account_id: ACCOUNT.public_id,
              amount: '50.00',
              type: 'expense',
              description: 'Streaming Sub',
              frequency: 'monthly',
              interval: 1,
              anchor_date: '2026-01-01',
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 50,
          offset: 0,
        }),
      ),
    );

    renderWithQuery(<SpendingPage />, '/spending/recurring');

    expect(await screen.findByText('Spending Command Center')).toBeInTheDocument();
    expect(await screen.findByText('Recurring Rules')).toBeInTheDocument();
    expect(await screen.findByText('Streaming Sub')).toBeInTheDocument();
  });

  it('switches between the remaining planning tabs after the KPI tab is removed', async () => {
    renderWithQuery(
      <>
        <LocationProbe />
        <SpendingPage />
      </>,
      '/spending/recurring',
    );

    expect(await screen.findByTestId('spending-tab-recurring')).toBeInTheDocument();
    expect(screen.getByTestId('spending-tab-budgets')).toBeInTheDocument();
    expect(screen.queryByTestId('spending-tab-kpis')).not.toBeInTheDocument();
    expect(screen.getByTestId('spending-tab-analytics')).toBeInTheDocument();

    // Switch to Budgets
    fireEvent.click(screen.getByTestId('spending-tab-budgets'));
    await waitFor(() => {
      expect(screen.getByTestId('route-location')).toHaveTextContent('/spending/budgets');
    });

    // Switch to Analytics
    fireEvent.click(screen.getByTestId('spending-tab-analytics'));
    await waitFor(() => {
      expect(screen.getByTestId('route-location')).toHaveTextContent('/spending/analytics');
    });
  });

  it('loads budget card spending for the selected calendar month across year boundaries', async () => {
    const requestedRanges: Array<[string | null, string | null]> = [];
    server.use(
      http.get('*/v1/spending/transactions/summary', ({ request }) => {
        const params = new URL(request.url).searchParams;
        requestedRanges.push([params.get('from_date'), params.get('to_date')]);
        return HttpResponse.json({
          income_total: '0',
          expense_total: '0',
          net_total: '0',
          category_totals: [
            { category_id: CATEGORY.public_id, category_name: 'Food', total: '262.80' },
          ],
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/spending');
    fireEvent.click(screen.getByTestId('spending-tab-budgets'));
    await screen.findByTestId('spending-budgets-month');
    fireEvent.click(screen.getByTestId('spending-budgets-month'));
    const januaryOption = screen
      .getAllByRole('option')
      .find((option) => option.textContent?.trim() === 'January 2027');
    expect(januaryOption).toBeDefined();
    fireEvent.click(januaryOption!);

    await waitFor(() => {
      expect(requestedRanges).toContainEqual([
        '2027-01-01T00:00:00.000Z',
        '2027-01-31T23:59:59.999Z',
      ]);
    });
  });

  it('shows the overall limit and uncovered spend on the Money Budget tab', async () => {
    server.use(
      http.get('*/v1/spending/budgets/month-status', () =>
        HttpResponse.json({
          month: '2026-11',
          as_of: '2026-11-28',
          overall: {
            kind: 'overall',
            category_id: null,
            category_name: null,
            category_group_id: null,
            category_group_name: null,
            limit: '500.00',
            spent: '450.00',
            remaining: '50.00',
            used_pct: 90,
            status: 'warning',
          },
          lines: [],
          covered_spend: '325.00',
          covered_limit: '400.00',
          uncovered_spend: '125.00',
          used_pct: 81.25,
          breached_count: 0,
          total_spend: '450.00',
        }),
      ),
    );

    renderWithQuery(<SpendingPage />, '/money/budget');

    expect(await screen.findByRole('heading', { name: 'Budget' })).toBeInTheDocument();
    const overall = await screen.findByTestId('budget-overall-limit');
    expect(overall).toHaveTextContent('$450.00');
    expect(overall).toHaveTextContent('$500.00');
    expect(overall).toHaveTextContent('$50.00 remaining');
    expect(screen.getByTestId('budget-uncovered-spend')).toHaveTextContent('$125.00');
    expect(screen.getByTestId('money-tab-budget')).toHaveAttribute('aria-current', 'page');
  });

  it('creates a recurring rule and displays it in the list', async () => {
    let createdRule: Record<string, unknown> | null = null;
    server.use(
      http.post('*/v1/spending/recurring', async ({ request }) => {
        createdRule = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'rec-new',
          ...createdRule,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/spending/recurring');

    // Wait for categories to load
    expect(await screen.findByText('Recurring Rules')).toBeInTheDocument();

    const newBtn = screen.getByRole('button', { name: /New Rule/i });
    fireEvent.click(newBtn);

    expect(await screen.findByText('New Recurring Rule')).toBeInTheDocument();

    // Fill amount and description
    const amountInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(amountInput, { target: { value: '99.99' } });

    const descInput = screen.getByPlaceholderText(/Netflix/i);
    fireEvent.change(descInput, { target: { value: 'Gym Membership' } });

    // Submit
    const submitBtn = screen.getByRole('button', { name: 'Create Rule' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(createdRule).toEqual(
        expect.objectContaining({
          amount: 99.99,
          description: 'Gym Membership',
        }),
      );
    });
  });

  it('deactivates recurring rule with confirmation dialog', async () => {
    let deactivatedId: string | null = null;
    server.use(
      http.get('*/v1/spending/recurring', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'rec-deact-1',
              category_id: CATEGORY.public_id,
              account_id: ACCOUNT.public_id,
              amount: '15.00',
              type: 'expense',
              description: 'Active Service',
              frequency: 'monthly',
              interval: 1,
              anchor_date: '2026-01-01',
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 50,
          offset: 0,
        }),
      ),
      http.delete('*/v1/spending/recurring/:id', ({ params }) => {
        deactivatedId = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithQuery(<SpendingPage />, '/spending/recurring');

    expect(await screen.findByText('Active Service')).toBeInTheDocument();

    // Click deactivate toggle
    const toggleBtn = screen.getByTestId('spending-recurring-deactivate');
    fireEvent.click(toggleBtn);

    expect(await screen.findByText('Deactivate recurring rule?')).toBeInTheDocument();

    // Confirm dialog
    const confirmBtn = screen.getByRole('button', { name: 'Deactivate rule' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deactivatedId).toBe('rec-deact-1');
    });
  });

  it('creates and manages categories from dialog', async () => {
    let createdCategory: Record<string, unknown> | null = null;
    server.use(
      http.post('*/v1/spending/categories', async ({ request }) => {
        createdCategory = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'cat-new-created',
          name: createdCategory?.name ?? '',
          color: createdCategory?.color ?? null,
          is_system: false,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/spending/recurring');

    const catBtn = await screen.findByRole('button', { name: /Categories/i });
    fireEvent.click(catBtn);

    expect(await screen.findByText('Manage Categories')).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText('Category name');
    fireEvent.change(nameInput, { target: { value: 'Entertainment' } });

    const addBtn = screen.getByRole('button', { name: 'Add Category' });
    fireEvent.click(addBtn);

    await waitFor(() => {
      expect(createdCategory).toEqual(
        expect.objectContaining({
          name: 'Entertainment',
        }),
      );
    });

    // The dialog closes once the category is created. The Oct restructure
    // (56f9956) dropped the setIsCategoriesModalOpen(false) call, which
    // left the dialog open with a cleared form after a successful create.
    await waitFor(() => {
      expect(screen.queryByText('Manage Categories')).not.toBeInTheDocument();
    });
  });

  it('keeps the selected-month budget summary in one place on Money Budget', async () => {
    renderWithQuery(<SpendingPage />, '/money/budget');
    await screen.findByTestId('spending-budgets-month');

    expect(screen.queryByText(/Month Spent/)).not.toBeInTheDocument();
    expect(screen.getByTestId('budget-month-status')).toBeInTheDocument();
  });

  it('allows selecting multi-month budget performance range on budgets tab', async () => {
    server.use(
      http.get('*/v1/spending/analytics/budget-performance', () =>
        HttpResponse.json({
          from: '2026-01-01',
          to: '2026-03-31',
          categories: [
            {
              category_id: CATEGORY.public_id,
              category_name: 'Food',
              budget_amount: '900.00',
              actual_amount: '650.00',
              utilization_pct: 72.2,
              remaining: '250.00',
              monthly_breakdown: [
                {
                  month: '2026-01',
                  budget_amount: '300.00',
                  actual_amount: '200.00',
                  utilization_pct: 66.7,
                  remaining: '100.00',
                },
                {
                  month: '2026-02',
                  budget_amount: '300.00',
                  actual_amount: '250.00',
                  utilization_pct: 83.3,
                  remaining: '50.00',
                },
                {
                  month: '2026-03',
                  budget_amount: '300.00',
                  actual_amount: '200.00',
                  utilization_pct: 66.7,
                  remaining: '100.00',
                },
              ],
            },
          ],
        }),
      ),
    );

    renderWithQuery(<SpendingPage />, '/spending/budgets');

    const threeMonthsBtn = await screen.findByRole('button', { name: '3 Months' });
    fireEvent.click(threeMonthsBtn);

    expect(await screen.findByText('Food')).toBeInTheDocument();
    expect(screen.getByText(/72% utilized overall/i)).toBeInTheDocument();
  });

  it('shows recurring rules section on /money/budget and edits an nth_weekday rule', async () => {
    let updatedPayload: Record<string, unknown> | null = null;
    server.use(
      http.get('*/v1/spending/recurring', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'rec-friday',
              category_id: CATEGORY.public_id,
              account_id: ACCOUNT.public_id,
              amount: '1200.00',
              type: 'expense',
              description: 'First Friday Rent',
              frequency: 'monthly',
              interval: 1,
              anchor_date: '2026-01-01',
              next_due_date: '2026-12-04',
              monthly_mode: 'nth_weekday',
              by_ordinal: 1,
              by_weekday: 4,
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 50,
          offset: 0,
        }),
      ),
      http.patch('*/v1/spending/recurring/rec-friday', async ({ request }) => {
        updatedPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'rec-friday',
          category_id: CATEGORY.public_id,
          account_id: ACCOUNT.public_id,
          amount: '1250.00',
          type: 'expense',
          description: 'First Friday Rent',
          frequency: 'monthly',
          interval: 1,
          anchor_date: '2026-01-01',
          next_due_date: '2026-12-11',
          monthly_mode: 'nth_weekday',
          by_ordinal: 2,
          by_weekday: 4,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/money/budget');

    expect(await screen.findByText('Recurring Rules')).toBeInTheDocument();
    expect(await screen.findByText('First Friday Rent')).toBeInTheDocument();
    expect(screen.getByText('Every month on the first Friday')).toBeInTheDocument();
    expect(screen.getByTestId('spending-open-add-recurring')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('spending-recurring-edit-rec-friday'));

    expect(await screen.findByText('Edit Recurring Rule')).toBeInTheDocument();
    expect(screen.getByTestId('spending-recurring-anchor-date')).not.toBeDisabled();
    expect(screen.getByTestId('spending-recurring-monthly-mode')).toHaveTextContent(
      'On the Nth weekday',
    );
    expect(screen.getByTestId('spending-recurring-ordinal')).toHaveTextContent('First');
    expect(screen.getByTestId('spending-recurring-weekday')).toHaveTextContent('Friday');

    fireEvent.click(screen.getByTestId('spending-recurring-anchor-date'));
    fireEvent.click(screen.getByRole('button', { name: /15th/i }));

    fireEvent.change(screen.getByTestId('spending-recurring-amount'), {
      target: { value: '1250' },
    });
    await selectDropdownOption('spending-recurring-ordinal', 'Second');

    fireEvent.click(screen.getByTestId('spending-recurring-update'));

    await waitFor(() => {
      expect(updatedPayload).toEqual(
        expect.objectContaining({
          amount: 1250,
          anchor_date: '2026-01-15',
          frequency: 'monthly',
          monthly_mode: 'nth_weekday',
          by_ordinal: 2,
          by_weekday: 4,
        }),
      );
    });
  });

  it('creates a monthly 1st Friday (nth_weekday) recurring rule from /money/budget', async () => {
    let createdRule: Record<string, unknown> | null = null;
    server.use(
      http.post('*/v1/spending/recurring', async ({ request }) => {
        createdRule = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'rec-1st-fri',
          ...createdRule,
          next_due_date: '2026-12-04',
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/money/budget');

    fireEvent.click(await screen.findByTestId('spending-open-add-recurring'));
    expect(await screen.findByText('New Recurring Rule')).toBeInTheDocument();

    await selectDropdownOption('spending-recurring-monthly-mode', 'On the Nth weekday');
    await selectDropdownOption('spending-recurring-ordinal', 'First');
    await selectDropdownOption('spending-recurring-weekday', 'Friday');

    expect(screen.getByTestId('spending-recurring-schedule-help')).toHaveTextContent(
      /first Friday/i,
    );

    fireEvent.change(screen.getByTestId('spending-recurring-amount'), {
      target: { value: '250' },
    });
    fireEvent.change(screen.getByTestId('spending-recurring-description'), {
      target: { value: '1st Friday SIP' },
    });

    fireEvent.click(screen.getByTestId('spending-recurring-create'));

    await waitFor(() => {
      expect(createdRule).toEqual(
        expect.objectContaining({
          amount: 250,
          description: '1st Friday SIP',
          frequency: 'monthly',
          monthly_mode: 'nth_weekday',
          by_ordinal: 1,
          by_weekday: 4,
        }),
      );
    });
  });

  it('clears nth_weekday fields and sends day_of_month when switching frequency to weekly on edit', async () => {
    let updatedPayload: Record<string, unknown> | null = null;
    server.use(
      http.get('*/v1/spending/recurring', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'rec-switch',
              category_id: CATEGORY.public_id,
              account_id: ACCOUNT.public_id,
              amount: '50.00',
              type: 'expense',
              description: 'Switch Frequency Rule',
              frequency: 'monthly',
              interval: 1,
              anchor_date: '2026-01-01',
              next_due_date: '2026-12-04',
              monthly_mode: 'nth_weekday',
              by_ordinal: 1,
              by_weekday: 4,
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 50,
          offset: 0,
        }),
      ),
      http.patch('*/v1/spending/recurring/rec-switch', async ({ request }) => {
        updatedPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'rec-switch',
          category_id: CATEGORY.public_id,
          account_id: ACCOUNT.public_id,
          amount: '50.00',
          type: 'expense',
          description: 'Switch Frequency Rule',
          frequency: 'weekly',
          interval: 1,
          anchor_date: '2026-01-01',
          next_due_date: '2026-12-04',
          monthly_mode: 'day_of_month',
          by_ordinal: null,
          by_weekday: null,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }),
    );

    renderWithQuery(<SpendingPage />, '/money/budget');

    fireEvent.click(await screen.findByTestId('spending-recurring-edit-rec-switch'));
    await selectDropdownOption('spending-recurring-frequency', 'Weekly');

    expect(screen.queryByTestId('spending-recurring-monthly-mode')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('spending-recurring-update'));

    await waitFor(() => {
      expect(updatedPayload).toEqual(
        expect.objectContaining({
          frequency: 'weekly',
          monthly_mode: 'day_of_month',
          by_ordinal: null,
          by_weekday: null,
        }),
      );
    });
  });
});
