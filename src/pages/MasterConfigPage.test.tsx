import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { ToastProvider } from '../components/ui/toast';
import { http, HttpResponse } from 'msw';

import { MasterConfigPage } from './MasterConfigPage';
import { server } from '../test/setup';
import { useWorkspaceStore } from '../store/workspaceStore';
import { useAuthStore } from '../store/authStore';

const renderWithQuery = (ui: React.ReactNode, initialEntries?: string[]) => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
};

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

const commonHandlers = (workspaceId: string, workspaceName: string) => [
  http.get('*/v1/platform/workspaces/', () =>
    HttpResponse.json({
      items: [
        {
          public_id: workspaceId,
          name: workspaceName,
          description: null,
          is_active: true,
          role: 'owner',
        },
      ],
    }),
  ),
  http.get(`*/v1/platform/workspaces/${workspaceId}/reset-demo/status`, () =>
    HttpResponse.json({
      enabled: false,
      allowed: false,
      workspace_public_id: workspaceId,
      workspace_name: workspaceName,
      role: 'owner',
      reason: null,
    }),
  ),
  http.get('*/v1/finance/currencies', () =>
    HttpResponse.json([
      { code: 'USD', name: 'US Dollar', symbol: '$', minor_unit: 2, is_active: true },
    ]),
  ),
  http.get('*/v1/finance/accounts', () =>
    HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
  ),
  http.get('*/v1/finance/settings', () =>
    HttpResponse.json({
      reporting_currency_code: null,
      currency_display_preference: 'symbol',
      updated_at: '2026-06-10T00:00:00Z',
    }),
  ),
  http.get('*/v1/finance/settings/user', () =>
    HttpResponse.json({
      reporting_currency_override_code: null,
      currency_display_preference_override: null,
      workspace_reporting_currency_code: null,
      workspace_currency_display_preference: 'symbol',
      effective_reporting_currency_code: null,
      effective_currency_display_preference: 'symbol',
      updated_at: '2026-06-10T00:00:00Z',
    }),
  ),
  http.get('*/v1/spending/categories', () =>
    HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
  ),
  http.get('*/v1/spending/category-groups', () =>
    HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
  ),
  http.get('*/v1/summaries/weekly/settings', () =>
    HttpResponse.json({
      cadence_day_of_week: 0,
      cadence_hour_utc: 1,
      updated_at: '2026-06-10T00:00:00Z',
    }),
  ),
  http.get('*/v1/investing/instruments', () => HttpResponse.json([])),
  http.get('*/v1/auth/me/auth-identities', () =>
    HttpResponse.json({
      has_password: true,
      providers: [],
    }),
  ),
];

describe('MasterConfigPage', () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkspaceStore.getState().clearActiveWorkspace();
    useAuthStore.setState({
      isAuthenticated: true,
      isAuthResolved: true,
      user: {
        public_id: 'user-1',
        email: 'user@example.com',
        username: 'user',
        is_active: true,
        timezone: null,
      },
    });
  });

  it('persists a reusable user timezone preference', async () => {
    const workspaceId = '11111111-1111-1111-1111-111111111111';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
    let savedTimezone = '';
    server.use(
      http.patch('*/v1/auth/me/timezone', async ({ request }) => {
        const body = (await request.json()) as { timezone: string };
        savedTimezone = body.timezone;
        return HttpResponse.json({
          ...useAuthStore.getState().user,
          timezone: body.timezone,
        });
      }),
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      ...commonHandlers(workspaceId, 'Primary Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);
    const preferencesTab = await screen.findByTestId('settings-tab-preferences');
    preferencesTab.focus();
    fireEvent.keyDown(preferencesTab, { key: 'Enter', code: 'Enter' });
    fireEvent.change(await screen.findByTestId('master-user-timezone'), {
      target: { value: 'Asia/Kolkata' },
    });
    fireEvent.click(screen.getByTestId('master-user-timezone-save'));

    expect(await screen.findByText('Timezone saved.')).toBeInTheDocument();
    expect(savedTimezone).toBe('Asia/Kolkata');
    expect(useAuthStore.getState().user?.timezone).toBe('Asia/Kolkata');
  });

  it('resets the active workspace rather than the first workspace in the list', async () => {
    const workspaceA = '11111111-1111-1111-1111-111111111111';
    const workspaceB = '22222222-2222-2222-2222-222222222222';
    let resetTarget: string | null = null;

    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceB);

    server.use(
      http.get('*/v1/platform/workspaces/', () =>
        HttpResponse.json({
          items: [
            {
              public_id: workspaceA,
              name: 'Alpha Workspace',
              description: null,
              is_active: true,
              role: 'owner',
            },
            {
              public_id: workspaceB,
              name: 'Beta Workspace',
              description: null,
              is_active: true,
              role: 'owner',
            },
          ],
        }),
      ),
      http.get(`*/v1/platform/workspaces/${workspaceB}/reset-demo/status`, () =>
        HttpResponse.json({
          enabled: true,
          allowed: true,
          workspace_public_id: workspaceB,
          workspace_name: 'Beta Workspace',
          role: 'owner',
          reason: null,
        }),
      ),
      http.get('*/v1/finance/currencies', () =>
        HttpResponse.json([
          { code: 'USD', name: 'US Dollar', symbol: '$', minor_unit: 2, is_active: true },
        ]),
      ),
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/finance/settings', () =>
        HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.get('*/v1/finance/settings/user', () =>
        HttpResponse.json({
          reporting_currency_override_code: null,
          currency_display_preference_override: null,
          workspace_reporting_currency_code: null,
          workspace_currency_display_preference: 'symbol',
          effective_reporting_currency_code: null,
          effective_currency_display_preference: 'symbol',
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/spending/category-groups', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/summaries/weekly/settings', () =>
        HttpResponse.json({
          cadence_day_of_week: 0,
          cadence_hour_utc: 1,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.post('*/v1/platform/workspaces/:workspaceId/reset-demo', ({ params }) => {
        resetTarget = String(params.workspaceId);
        return HttpResponse.json({ status: 'reset_success' });
      }),
    );

    renderWithQuery(<MasterConfigPage />);

    const dangerTab = await screen.findByTestId('settings-tab-danger');
    dangerTab.focus();
    fireEvent.keyDown(dangerTab, { key: 'Enter', code: 'Enter' });
    expect(await screen.findByText('Beta Workspace')).toBeInTheDocument();
    const resetButton = screen.getByTestId('master-demo-reset-button');
    await waitFor(() => expect(resetButton).not.toBeDisabled());
    fireEvent.click(resetButton);

    const confirmButton = screen.getByRole('button', { name: 'Reset & Seed' });
    expect(confirmButton).toBeDisabled();

    fireEvent.change(screen.getByTestId('master-demo-reset-confirmation'), {
      target: { value: 'Beta Workspace' },
    });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(resetTarget).toBe(workspaceB);
    });
  }, 20000);

  it('shows reset section with disabled action and reason when reset is not allowed', async () => {
    const workspaceId = '33333333-3333-3333-3333-333333333333';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/platform/workspaces/', () =>
        HttpResponse.json({
          items: [
            {
              public_id: workspaceId,
              name: 'Member Workspace',
              description: null,
              is_active: true,
              role: 'member',
            },
          ],
        }),
      ),
      http.get(`*/v1/platform/workspaces/${workspaceId}/reset-demo/status`, () =>
        HttpResponse.json({
          enabled: true,
          allowed: false,
          workspace_public_id: workspaceId,
          workspace_name: 'Member Workspace',
          role: 'member',
          reason: 'insufficient_role',
        }),
      ),
      http.get('*/v1/finance/currencies', () =>
        HttpResponse.json([
          { code: 'USD', name: 'US Dollar', symbol: '$', minor_unit: 2, is_active: true },
        ]),
      ),
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/finance/settings', () =>
        HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.get('*/v1/finance/settings/user', () =>
        HttpResponse.json({
          reporting_currency_override_code: null,
          currency_display_preference_override: null,
          workspace_reporting_currency_code: null,
          workspace_currency_display_preference: 'symbol',
          effective_reporting_currency_code: null,
          effective_currency_display_preference: 'symbol',
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/spending/category-groups', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/summaries/weekly/settings', () =>
        HttpResponse.json({
          cadence_day_of_week: 0,
          cadence_hour_utc: 1,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
    );

    renderWithQuery(<MasterConfigPage />);

    const dangerTab = await screen.findByTestId('settings-tab-danger');
    dangerTab.focus();
    fireEvent.keyDown(dangerTab, { key: 'Enter', code: 'Enter' });
    expect(await screen.findByTestId('master-demo-reset-section')).toBeInTheDocument();
    expect(await screen.findByText('insufficient_role')).toBeInTheDocument();
    expect(screen.getByTestId('master-demo-reset-button')).toBeDisabled();
  });

  it('sets the default spending account and excludes brokerage/inactive accounts from the picker', async () => {
    const workspaceId = '44444444-4444-4444-4444-444444444444';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
    let capturedPayload: Record<string, unknown> | null = null;

    server.use(
      http.get('*/v1/platform/workspaces/', () =>
        HttpResponse.json({
          items: [
            {
              public_id: workspaceId,
              name: 'Gamma Workspace',
              description: null,
              is_active: true,
              role: 'owner',
            },
          ],
        }),
      ),
      http.get(`*/v1/platform/workspaces/${workspaceId}/reset-demo/status`, () =>
        HttpResponse.json({
          enabled: false,
          allowed: false,
          workspace_public_id: workspaceId,
          workspace_name: 'Gamma Workspace',
          role: 'owner',
          reason: null,
        }),
      ),
      http.get('*/v1/finance/currencies', () =>
        HttpResponse.json([
          { code: 'USD', name: 'US Dollar', symbol: '$', minor_unit: 2, is_active: true },
        ]),
      ),
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'acc-wallet',
              name: 'Everyday Wallet',
              account_type: 'wallet',
              default_currency_code: 'USD',
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
            {
              public_id: 'acc-brokerage',
              name: 'Brokerage One',
              account_type: 'brokerage',
              default_currency_code: 'USD',
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
            {
              public_id: 'acc-inactive',
              name: 'Closed Wallet',
              account_type: 'wallet',
              default_currency_code: 'USD',
              is_active: false,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 3,
          limit: 200,
          offset: 0,
        }),
      ),
      http.get('*/v1/finance/settings', () =>
        HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          default_spending_account_id: null,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.patch('*/v1/finance/settings', async ({ request }) => {
        capturedPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          default_spending_account_id: 'acc-wallet',
          updated_at: '2026-06-11T00:00:00Z',
        });
      }),
      http.get('*/v1/finance/settings/user', () =>
        HttpResponse.json({
          reporting_currency_override_code: null,
          currency_display_preference_override: null,
          workspace_reporting_currency_code: null,
          workspace_currency_display_preference: 'symbol',
          effective_reporting_currency_code: null,
          effective_currency_display_preference: 'symbol',
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/spending/category-groups', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/summaries/weekly/settings', () =>
        HttpResponse.json({
          cadence_day_of_week: 0,
          cadence_hour_utc: 1,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
    );

    renderWithQuery(<MasterConfigPage />);

    const picker = await screen.findByTestId('master-default-spending-account');
    fireEvent.click(picker);

    // Eligible, active, non-brokerage account is offered...
    const walletOption = await screen.findByRole('option', { name: /Everyday Wallet/ });
    // ...but the brokerage and inactive accounts are not.
    expect(screen.queryByRole('option', { name: /Brokerage One/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Closed Wallet/ })).not.toBeInTheDocument();

    fireEvent.click(walletOption);
    fireEvent.click(screen.getByTestId('master-workspace-save'));

    await waitFor(() => {
      expect(capturedPayload).toMatchObject({ default_spending_account_id: 'acc-wallet' });
    });
  });

  it('saves a workspace locale/decimal-places display profile and a per-user override (spec-075)', async () => {
    const workspaceId = '66666666-6666-6666-6666-666666666666';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
    let workspacePayload: Record<string, unknown> | null = null;
    let userPayload: Record<string, unknown> | null = null;
    let userSettingsState = {
      reporting_currency_override_code: null,
      currency_display_preference_override: null,
      workspace_reporting_currency_code: null,
      workspace_currency_display_preference: 'symbol',
      effective_reporting_currency_code: null,
      effective_currency_display_preference: 'symbol',
      locale_override: null as string | null,
      decimal_places_override: null,
      workspace_locale: 'en-US',
      workspace_decimal_places: 2,
      effective_locale: 'en-US',
      effective_decimal_places: 2,
      updated_at: '2026-06-10T00:00:00Z',
    };

    server.use(
      http.get('*/v1/platform/workspaces/', () =>
        HttpResponse.json({
          items: [
            {
              public_id: workspaceId,
              name: 'Epsilon Workspace',
              description: null,
              is_active: true,
              role: 'owner',
            },
          ],
        }),
      ),
      http.get(`*/v1/platform/workspaces/${workspaceId}/reset-demo/status`, () =>
        HttpResponse.json({
          enabled: false,
          allowed: false,
          workspace_public_id: workspaceId,
          workspace_name: 'Epsilon Workspace',
          role: 'owner',
          reason: null,
        }),
      ),
      http.get('*/v1/finance/currencies', () => HttpResponse.json([])),
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/finance/settings', () =>
        HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          locale: 'en-US',
          decimal_places: 2,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.patch('*/v1/finance/settings', async ({ request }) => {
        workspacePayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          reporting_currency_code: null,
          currency_display_preference: 'symbol',
          locale: 'en-IN',
          decimal_places: 0,
          updated_at: '2026-06-11T00:00:00Z',
        });
      }),
      http.get('*/v1/finance/settings/user', () => HttpResponse.json(userSettingsState)),
      http.patch('*/v1/finance/settings/user', async ({ request }) => {
        userPayload = (await request.json()) as Record<string, unknown>;
        userSettingsState = {
          ...userSettingsState,
          locale_override: 'en-GB',
          effective_locale: 'en-GB',
          updated_at: '2026-06-11T00:00:00Z',
        };
        return HttpResponse.json(userSettingsState);
      }),
      http.get('*/v1/spending/category-groups', () =>
        HttpResponse.json({ items: [], total: 0, limit: 200, offset: 0 }),
      ),
      http.get('*/v1/summaries/weekly/settings', () =>
        HttpResponse.json({
          cadence_day_of_week: 0,
          cadence_hour_utc: 1,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
    );

    renderWithQuery(<MasterConfigPage />);

    const localePicker = await screen.findByTestId('master-workspace-locale');
    fireEvent.click(localePicker);
    fireEvent.click(await screen.findByRole('option', { name: /India/ }));

    const decimalsPicker = screen.getByTestId('master-workspace-decimal-places');
    fireEvent.click(decimalsPicker);
    fireEvent.click(await screen.findByRole('option', { name: '0 decimal places' }));

    fireEvent.click(screen.getByTestId('master-workspace-save'));

    await waitFor(() => {
      expect(workspacePayload).toMatchObject({ locale: 'en-IN', decimal_places: 0 });
    });

    const userLocalePicker = screen.getByTestId('master-user-locale-override');
    fireEvent.click(userLocalePicker);
    fireEvent.click(await screen.findByRole('option', { name: /Override: UK/ }));
    fireEvent.click(screen.getByTestId('master-user-save-override'));

    await waitFor(() => {
      expect(userPayload).toMatchObject({ locale_override: 'en-GB' });
    });

    expect(await screen.findByText(/en-GB/)).toBeInTheDocument();
  });

  it('splits settings into tabs and labels the account status action Activate/Deactivate', async () => {
    const workspaceId = '55555555-5555-5555-5555-555555555555';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'acc-active',
              name: 'Active Wallet',
              account_type: 'wallet',
              default_currency_code: 'USD',
              is_active: true,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 200,
          offset: 0,
        }),
      ),
      ...commonHandlers(workspaceId, 'Delta Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);

    expect(await screen.findByText('Settings')).toBeInTheDocument();
    expect(screen.queryByText('Master Configuration')).not.toBeInTheDocument();

    const accountsTab = await screen.findByTestId('settings-tab-accounts');
    accountsTab.focus();
    fireEvent.keyDown(accountsTab, { key: 'Enter', code: 'Enter' });

    expect(await screen.findByTestId('master-account-row-acc-active')).toHaveTextContent(
      'Deactivate',
    );
    expect(screen.queryByText('Toggle')).not.toBeInTheDocument();
  });

  it('deletes an unused category after confirmation', async () => {
    const workspaceId = '66666666-6666-6666-6666-666666666666';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
    let deleteCalled = false;
    let categoryItems = [
      {
        public_id: 'cat-groceries',
        name: 'Groceries',
        is_system: false,
        color: '#64748b',
        icon: null,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];

    server.use(
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({
          items: categoryItems,
          total: categoryItems.length,
          limit: 200,
          offset: 0,
        }),
      ),
      http.delete('*/v1/spending/categories/cat-groceries', () => {
        deleteCalled = true;
        categoryItems = [];
        return new HttpResponse(null, { status: 204 });
      }),
      ...commonHandlers(workspaceId, 'Delta Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);

    const categoriesTab = await screen.findByTestId('settings-tab-categories');
    categoriesTab.focus();
    fireEvent.keyDown(categoriesTab, { key: 'Enter', code: 'Enter' });
    const deleteButton = await screen.findByTestId('master-category-delete-cat-groceries');
    fireEvent.click(deleteButton);

    const confirmButton = await screen.findByTestId('master-category-delete-confirm');
    fireEvent.click(confirmButton);

    await waitFor(() => expect(deleteCalled).toBe(true));
    await waitFor(() =>
      expect(screen.queryByTestId('master-category-row-cat-groceries')).not.toBeInTheDocument(),
    );
  });

  it('shows the conflict reason when deleting a category still in use', async () => {
    const workspaceId = '77777777-7777-7777-7777-777777777777';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'cat-rent',
              name: 'Rent',
              is_system: false,
              color: '#64748b',
              icon: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 200,
          offset: 0,
        }),
      ),
      http.delete('*/v1/spending/categories/cat-rent', () =>
        HttpResponse.json(
          {
            detail:
              'Cannot delete a category that is in use by transactions, budgets, or recurring rules',
          },
          { status: 409 },
        ),
      ),
      ...commonHandlers(workspaceId, 'Epsilon Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);

    const categoriesTab = await screen.findByTestId('settings-tab-categories');
    categoriesTab.focus();
    fireEvent.keyDown(categoriesTab, { key: 'Enter', code: 'Enter' });
    const deleteButton = await screen.findByTestId('master-category-delete-cat-rent');
    fireEvent.click(deleteButton);

    const confirmButton = await screen.findByTestId('master-category-delete-confirm');
    fireEvent.click(confirmButton);

    expect(
      await screen.findByText(
        'Cannot delete a category that is in use by transactions, budgets, or recurring rules',
      ),
    ).toBeInTheDocument();
    // The row must remain since the delete was rejected.
    expect(screen.getByTestId('master-category-row-cat-rent')).toBeInTheDocument();
  });

  it('protects system categories from deletion', async () => {
    const workspaceId = '88888888-8888-8888-8888-888888888888';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/spending/categories', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'cat-uncategorized',
              name: 'Uncategorized',
              is_system: true,
              color: '#64748b',
              icon: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          limit: 200,
          offset: 0,
        }),
      ),
      ...commonHandlers(workspaceId, 'Zeta Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);

    const categoriesTab = await screen.findByTestId('settings-tab-categories');
    categoriesTab.focus();
    fireEvent.keyDown(categoriesTab, { key: 'Enter', code: 'Enter' });
    expect(await screen.findByText('Protected')).toBeInTheDocument();
    expect(
      screen.queryByTestId('master-category-delete-cat-uncategorized'),
    ).not.toBeInTheDocument();
  });

  it('loads and saves the weekly-summary cadence (spec-076)', async () => {
    const workspaceId = '77777777-7777-7777-7777-777777777777';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
    let savedCadence: { cadence_day_of_week: number; cadence_hour_utc: number } | null = null;

    server.use(
      // MSW resolves handlers in registration order and the first match wins,
      // so this override must come BEFORE the spread of commonHandlers' own
      // (default 0/1) settings handler.
      http.get('*/v1/summaries/weekly/settings', () =>
        HttpResponse.json({
          cadence_day_of_week: 2,
          cadence_hour_utc: 14,
          updated_at: '2026-06-10T00:00:00Z',
        }),
      ),
      http.put('*/v1/summaries/weekly/settings', async ({ request }) => {
        savedCadence = (await request.json()) as {
          cadence_day_of_week: number;
          cadence_hour_utc: number;
        };
        return HttpResponse.json({
          ...savedCadence,
          updated_at: '2026-06-11T00:00:00Z',
        });
      }),
      ...commonHandlers(workspaceId, 'Eta Workspace'),
    );

    renderWithQuery(<MasterConfigPage />);

    const summariesTab = await screen.findByTestId('settings-tab-summaries');
    summariesTab.focus();
    fireEvent.keyDown(summariesTab, { key: 'Enter', code: 'Enter' });

    expect(await screen.findByText('Weekly Summary Cadence')).toBeInTheDocument();
    // Wait for the fetched cadence (Wed/14:00) to hydrate the dropdowns before
    // saving — otherwise the save fires with the still-default (Mon/01:00) state.
    await screen.findByText('Wednesday');

    // #200: the selected UTC hour is translated into the user's local time so
    // they don't have to do the timezone math themselves.
    const localHint = await screen.findByTestId('master-summary-cadence-local-hint');
    expect(localHint).toHaveTextContent('14:00 UTC');
    expect(localHint).toHaveTextContent(/your local time/);

    const saveButton = screen.getByTestId('master-summary-cadence-save');
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(savedCadence).toEqual({ cadence_day_of_week: 2, cadence_hour_utc: 14 }),
    );
  });

  it('renders instruments tab and displays list of instruments with asset class badges', async () => {
    const workspaceId = '77777777-7777-7777-7777-777777777777';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/investing/instruments', () =>
        HttpResponse.json([
          {
            public_id: 'inst-1',
            symbol: 'AAPL',
            name: 'Apple Inc.',
            instrument_type: 'stock',
            ticker: 'AAPL',
            isin: 'US0378331005',
            exchange: 'NASDAQ',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
          {
            public_id: 'inst-2',
            symbol: 'SPY',
            name: 'SPDR S&P 500 ETF Trust',
            instrument_type: 'etf',
            ticker: 'SPY',
            isin: 'US78462F1030',
            exchange: 'NYSE',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
        ]),
      ),
      ...commonHandlers(workspaceId, 'Alpha Workspace'),
    );

    renderWithQuery(<MasterConfigPage />, ['/settings/instruments']);

    expect(await screen.findByTestId('master-instruments-section')).toBeInTheDocument();
    expect(await screen.findByTestId('master-instrument-row-inst-1')).toBeInTheDocument();
    expect(screen.getAllByText('AAPL')[0]).toBeInTheDocument();
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument();
    expect(screen.getByText('Stock')).toBeInTheDocument();
    expect(screen.getAllByText('SPY')[0]).toBeInTheDocument();
    expect(screen.getByText('SPDR S&P 500 ETF Trust')).toBeInTheDocument();
    expect(screen.getByText('ETF')).toBeInTheDocument();
    expect(screen.getByTestId('master-instrument-constituents-inst-2')).toBeInTheDocument();
  });

  it('creates a new instrument with asset class and identifiers', async () => {
    const workspaceId = '77777777-7777-7777-7777-777777777777';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    let createdPayload: Record<string, unknown> | null = null;

    server.use(
      http.post('*/v1/investing/instruments', async ({ request }) => {
        createdPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'inst-new',
          ...createdPayload,
          is_active: true,
          created_at: '2026-06-11T00:00:00Z',
          updated_at: '2026-06-11T00:00:00Z',
        });
      }),
      ...commonHandlers(workspaceId, 'Alpha Workspace'),
    );

    renderWithQuery(<MasterConfigPage />, ['/settings/instruments']);

    expect(await screen.findByTestId('master-instruments-section')).toBeInTheDocument();

    const addBtn = await screen.findByTestId('master-instrument-create-open');
    fireEvent.click(addBtn);

    const symbolInput = await screen.findByTestId('master-instrument-new-symbol');
    const nameInput = screen.getByTestId('master-instrument-new-name');
    const tickerInput = screen.getByTestId('master-instrument-new-ticker');

    fireEvent.change(symbolInput, { target: { value: 'MSFT' } });
    fireEvent.change(nameInput, { target: { value: 'Microsoft Corp' } });
    fireEvent.change(tickerInput, { target: { value: 'MSFT' } });

    const submitBtn = screen.getByTestId('master-instrument-create-submit');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(createdPayload).toEqual({
        symbol: 'MSFT',
        name: 'Microsoft Corp',
        instrument_type: 'stock',
        ticker: 'MSFT',
      });
    });
  });

  describe('ELSS lock-in on an instrument (spec-113 section 5.5)', () => {
    const elssFund = (overrides: Record<string, unknown> = {}) => ({
      public_id: 'inst-elss',
      symbol: 'ELSSFND',
      name: 'Quant ELSS Tax Saver Fund',
      instrument_type: 'mutual_fund',
      is_active: true,
      lock_in_months: null,
      lock_in_suggestion: 36,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      ...overrides,
    });

    const openEdit = async (instrument: Record<string, unknown>) => {
      const workspaceId = '77777777-7777-7777-7777-777777777777';
      useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);
      let patched: Record<string, unknown> | null = null;
      server.use(
        http.get('*/v1/investing/instruments', () => HttpResponse.json([instrument])),
        http.patch('*/v1/investing/instruments/inst-elss', async ({ request }) => {
          patched = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ ...instrument, ...patched });
        }),
        ...commonHandlers(workspaceId, 'Alpha Workspace'),
      );
      renderWithQuery(<MasterConfigPage />, ['/settings/instruments']);
      fireEvent.click(await screen.findByTestId('master-instrument-edit-inst-elss'));
      return () => patched;
    };

    it('offers 36 months when the name looks like ELSS, and applies it on request', async () => {
      const patched = await openEdit(elssFund());

      const field = (await screen.findByTestId(
        'master-instrument-edit-lock-in',
      )) as HTMLInputElement;
      expect(field.value).toBe('');
      const suggestion = screen.getByTestId('master-instrument-lock-in-suggestion');
      expect(suggestion).toHaveTextContent('36');

      fireEvent.click(suggestion);
      expect(field.value).toBe('36');

      fireEvent.click(screen.getByTestId('master-instrument-edit-save'));
      await waitFor(() => expect(patched()).toMatchObject({ lock_in_months: 36 }));
    });

    it('never applies the suggestion on its own', async () => {
      const patched = await openEdit(elssFund());
      await screen.findByTestId('master-instrument-edit-lock-in');

      fireEvent.click(screen.getByTestId('master-instrument-edit-save'));
      await waitFor(() => expect(patched()).not.toBeNull());
      expect(patched()?.lock_in_months).toBeNull();
    });

    it('shows a saved lock-in without a suggestion, and clearing it sends null', async () => {
      const patched = await openEdit(elssFund({ lock_in_months: 36, lock_in_suggestion: null }));

      const field = (await screen.findByTestId(
        'master-instrument-edit-lock-in',
      )) as HTMLInputElement;
      expect(field.value).toBe('36');
      expect(screen.queryByTestId('master-instrument-lock-in-suggestion')).not.toBeInTheDocument();

      fireEvent.change(field, { target: { value: '' } });
      fireEvent.click(screen.getByTestId('master-instrument-edit-save'));
      await waitFor(() => expect(patched()).not.toBeNull());
      expect(patched()?.lock_in_months).toBeNull();
    });

    it('refuses a lock-in outside 1-120 months', async () => {
      const patched = await openEdit(elssFund());
      const field = await screen.findByTestId('master-instrument-edit-lock-in');

      fireEvent.change(field, { target: { value: '500' } });
      expect(screen.getByTestId('master-instrument-edit-save')).toBeDisabled();
      expect(screen.getByTestId('master-instrument-lock-in-error')).toBeInTheDocument();
      expect(patched()).toBeNull();
    });
  });

  it('manages constituent breakdown for funds with weights', async () => {
    const workspaceId = '77777777-7777-7777-7777-777777777777';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    let upsertPayload: { constituents?: Array<Record<string, unknown>> } | null = null;

    server.use(
      http.get('*/v1/investing/instruments', () =>
        HttpResponse.json([
          {
            public_id: 'inst-etf-1',
            symbol: 'QQQ',
            name: 'Invesco QQQ Trust',
            instrument_type: 'etf',
            ticker: 'QQQ',
            isin: 'US46090E1038',
            exchange: 'NASDAQ',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
        ]),
      ),
      http.post('*/v1/investing/instruments/inst-etf-1/constituents', async ({ request }) => {
        upsertPayload = (await request.json()) as {
          constituents?: Array<Record<string, unknown>>;
        };
        return HttpResponse.json([
          {
            public_id: 'const-1',
            company_name: 'Apple Inc',
            company_ticker: 'AAPL',
            company_isin: 'US0378331005',
            weight: '0.0880',
            as_of_date: '2026-06-11',
          },
        ]);
      }),
      ...commonHandlers(workspaceId, 'Alpha Workspace'),
    );

    renderWithQuery(<MasterConfigPage />, ['/settings/instruments']);

    const constituentsBtn = await screen.findByTestId('master-instrument-constituents-inst-etf-1');
    fireEvent.click(constituentsBtn);

    expect(await screen.findByText(/Constituent Breakdown — QQQ/)).toBeInTheDocument();

    const pasteArea = await screen.findByTestId('master-constituents-paste');
    fireEvent.change(pasteArea, {
      target: { value: 'Apple Inc, AAPL, US0378331005, 8.8%' },
    });

    const applyPasteBtn = screen.getByTestId('master-constituents-paste-apply');
    fireEvent.click(applyPasteBtn);

    const saveBtn = screen.getByTestId('master-constituents-save');
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(upsertPayload).toBeDefined();
      expect(upsertPayload?.constituents?.[0]).toEqual({
        company_name: 'Apple Inc',
        company_ticker: 'AAPL',
        company_isin: 'US0378331005',
        weight: '0.0880',
      });
    });
  });

  it('preserves typed account name when active workspace first finishes loading, and clears it on real workspace switch', async () => {
    const ws1 = '99999999-9999-9999-9999-999999999991';
    const ws2 = '99999999-9999-9999-9999-999999999992';
    useWorkspaceStore.getState().clearActiveWorkspace();

    let resolveWorkspaces!: (value: Response) => void;
    let resolved = false;
    const workspacesGate = new Promise<Response>((resolve) => {
      resolveWorkspaces = resolve;
    });

    server.use(
      http.get('*/v1/platform/workspaces/', async () => {
        if (!resolved) {
          return workspacesGate;
        }
        return HttpResponse.json({
          items: [
            { public_id: ws1, name: 'Workspace One', description: null, is_active: true, role: 'owner' },
            { public_id: ws2, name: 'Workspace Two', description: null, is_active: true, role: 'owner' },
          ],
        });
      }),
      ...commonHandlers(ws1, 'Workspace One'),
    );

    renderWithQuery(<MasterConfigPage />, ['/settings/accounts']);

    const nameInput = await screen.findByTestId('master-account-name');
    fireEvent.change(nameInput, { target: { value: 'Monthly 15th Wallet' } });
    expect(nameInput).toHaveValue('Monthly 15th Wallet');

    resolved = true;
    resolveWorkspaces(
      HttpResponse.json({
        items: [
          { public_id: ws1, name: 'Workspace One', description: null, is_active: true, role: 'owner' },
          { public_id: ws2, name: 'Workspace Two', description: null, is_active: true, role: 'owner' },
        ],
      }),
    );

    await waitFor(() => {
      expect(useWorkspaceStore.getState().activeWorkspaceId).toBe(ws1);
    });
    expect(screen.getByTestId('master-account-name')).toHaveValue('Monthly 15th Wallet');

    act(() => {
      useWorkspaceStore.getState().setActiveWorkspaceId(ws2);
    });
    await waitFor(() => {
      expect(screen.getByTestId('master-account-name')).toHaveValue('');
    });
  });

  it('pre-fills instrument search from the ?q= query parameter', async () => {
    const workspaceId = '99999999-9999-9999-9999-999999999993';
    useWorkspaceStore.getState().setActiveWorkspaceId(workspaceId);

    server.use(
      http.get('*/v1/investing/instruments', () =>
        HttpResponse.json([
          {
            public_id: 'inst-qqq',
            symbol: 'QQQ',
            name: 'Invesco QQQ Trust',
            instrument_type: 'etf',
            ticker: 'QQQ',
            isin: 'US46090E1038',
            exchange: 'NASDAQ',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
          {
            public_id: 'inst-aapl',
            symbol: 'AAPL',
            name: 'Apple Inc.',
            instrument_type: 'stock',
            ticker: 'AAPL',
            isin: 'US0378331005',
            exchange: 'NASDAQ',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
        ]),
      ),
      ...commonHandlers(workspaceId, 'Search Workspace'),
    );

    renderWithQuery(<MasterConfigPage />, ['/settings/instruments?q=QQQ']);

    const searchInput = await screen.findByTestId('master-instrument-search');
    expect(searchInput).toHaveValue('QQQ');
    expect(await screen.findByTestId('master-instrument-row-inst-qqq')).toBeInTheDocument();
    expect(screen.queryByTestId('master-instrument-row-inst-aapl')).not.toBeInTheDocument();
  });
});
