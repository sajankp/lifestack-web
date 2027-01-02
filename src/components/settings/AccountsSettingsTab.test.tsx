import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '../../test/setup';
import { AccountsSettingsTab } from './AccountsSettingsTab';

vi.mock('../../hooks/useActiveWorkspace', () => ({
  useActiveWorkspace: () => ({
    activeWorkspace: { public_id: 'ws-1', name: 'Personal' },
  }),
}));

const renderTab = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <AccountsSettingsTab />
    </QueryClientProvider>,
  );
  return { client, invalidateSpy };
};

describe('AccountsSettingsTab initial balance (spec-122)', () => {
  let capturedCreate: Record<string, unknown> | null = null;
  let capturedPatch: Record<string, unknown> | null = null;

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    capturedCreate = null;
    capturedPatch = null;
    server.use(
      http.get('*/v1/finance/currencies', () =>
        HttpResponse.json([{ code: 'USD', name: 'US Dollar', symbol: '$', minor_unit: 2 }]),
      ),
      http.get('*/v1/finance/accounts', () =>
        HttpResponse.json({
          items: [
            {
              public_id: 'acc-1',
              name: 'Broker',
              account_type: 'brokerage',
              default_currency_code: 'USD',
              opening_balance: '250.50',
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
      http.post('*/v1/finance/accounts', async ({ request }) => {
        capturedCreate = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            public_id: 'acc-2',
            ...capturedCreate,
            is_active: true,
            created_at: '2026-01-02T00:00:00Z',
            updated_at: '2026-01-02T00:00:00Z',
          },
          { status: 201 },
        );
      }),
      http.patch('*/v1/finance/accounts/acc-1', async ({ request }) => {
        capturedPatch = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          public_id: 'acc-1',
          name: 'Broker',
          account_type: 'brokerage',
          default_currency_code: 'USD',
          opening_balance: String(capturedPatch.opening_balance ?? '0'),
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        });
      }),
    );
  });

  it('creates an account with a negative initial balance and invalidates balance queries', async () => {
    const { invalidateSpy } = renderTab();
    await screen.findByText('Broker');
    expect(screen.getByText('250.50')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('master-account-name'), {
      target: { value: 'Credit Card' },
    });
    fireEvent.click(screen.getByTestId('master-account-currency'));
    fireEvent.click(await screen.findByText('USD $'));
    fireEvent.change(screen.getByTestId('master-account-opening-balance'), {
      target: { value: '-125.75' },
    });
    fireEvent.click(screen.getByTestId('master-account-create'));

    await waitFor(() => expect(capturedCreate).not.toBeNull());
    expect(capturedCreate?.opening_balance).toBe('-125.75');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['net-worth'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['investing', 'summary'] });
  });

  it('edits an account initial balance and saves it', async () => {
    const { invalidateSpy } = renderTab();
    await screen.findByText('Broker');

    fireEvent.click(screen.getByTestId('master-account-edit-acc-1'));
    const editInput = screen.getByTestId('master-account-edit-opening-balance') as HTMLInputElement;
    expect(editInput.value).toBe('250.50');

    fireEvent.change(editInput, { target: { value: '1000.00' } });
    fireEvent.click(screen.getByTestId('master-account-save'));

    await waitFor(() => expect(capturedPatch).not.toBeNull());
    expect(capturedPatch?.opening_balance).toBe('1000.00');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['net-worth'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['investing', 'summary'] });
  });
});
