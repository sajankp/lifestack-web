import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Trash2 } from 'lucide-react';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { queryKeys } from '../../lib/queryKeys';
import { financeService } from '../../services/finance';
import { accountTypeOptions } from '../../utils/accountTypes';
import { DropdownSelect } from '../DropdownSelect';
import { AccountTypeBadge, CurrencyBadge, StatusBadge } from '../finance/Badges';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { scrollEditorIntoView } from './settingsUtils';

export const AccountsSettingsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const { activeWorkspace: currentWorkspace } = useActiveWorkspace(true);
  const activeWorkspaceId = currentWorkspace?.public_id;

  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<
    'bank' | 'brokerage' | 'wallet' | 'card' | 'gift_card'
  >('wallet');
  const [newAccountCurrency, setNewAccountCurrency] = useState('');
  const [newAccountOpeningBalance, setNewAccountOpeningBalance] = useState('0');
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editingAccountName, setEditingAccountName] = useState('');
  const [editingAccountType, setEditingAccountType] = useState<
    'bank' | 'brokerage' | 'wallet' | 'card' | 'gift_card'
  >('wallet');
  const [editingAccountCurrency, setEditingAccountCurrency] = useState('');
  const [editingAccountOpeningBalance, setEditingAccountOpeningBalance] = useState('0');
  const [editingAccountIsActive, setEditingAccountIsActive] = useState(true);
  const [accountPendingDelete, setAccountPendingDelete] = useState<{
    publicId: string;
    name: string;
  } | null>(null);

  const previousWorkspaceIdRef = React.useRef<string | undefined>(activeWorkspaceId);

  React.useEffect(() => {
    const previousWorkspaceId = previousWorkspaceIdRef.current;
    previousWorkspaceIdRef.current = activeWorkspaceId;
    if (!previousWorkspaceId || previousWorkspaceId === activeWorkspaceId) {
      return;
    }
    setEditingAccountId(null);
    setEditingAccountName('');
    setEditingAccountType('wallet');
    setEditingAccountCurrency('');
    setEditingAccountOpeningBalance('0');
    setEditingAccountIsActive(true);
    setAccountPendingDelete(null);
    setNewAccountName('');
    setNewAccountOpeningBalance('0');
  }, [activeWorkspaceId]);

  const { data: currencies = [] } = useQuery({
    queryKey: queryKeys.finance.currencies('master-config'),
    queryFn: () => financeService.getCurrencies(),
  });
  const { data: accountsResponse } = useQuery({
    queryKey: queryKeys.finance.accounts('master-config'),
    queryFn: () => financeService.getAccounts(200, 0),
  });

  const accounts = accountsResponse?.items ?? [];

  const currencyOptions = useMemo(
    () =>
      currencies.map((currency) => ({
        value: currency.code,
        label: `${currency.code} ${currency.symbol ?? ''}`.trim(),
      })),
    [currencies],
  );

  const invalidateBalanceQueries = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts() });
    queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts('master-config') });
    queryClient.invalidateQueries({ queryKey: queryKeys.netWorth.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.investing.summary() });
    queryClient.invalidateQueries({ queryKey: queryKeys.investing.performance.summary() });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  };

  const createAccountMutation = useMutation({
    mutationFn: () =>
      financeService.createAccount({
        name: newAccountName.trim(),
        account_type: newAccountType,
        default_currency_code: newAccountCurrency,
        opening_balance: newAccountOpeningBalance.trim() || '0',
      }),
    onSuccess: () => {
      setNewAccountName('');
      setNewAccountOpeningBalance('0');
      invalidateBalanceQueries();
    },
  });

  const toggleAccountActiveMutation = useMutation({
    mutationFn: (payload: { publicId: string; isActive: boolean }) =>
      financeService.updateAccount(payload.publicId, { is_active: payload.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts('master-config') });
    },
  });

  const updateAccountMutation = useMutation({
    mutationFn: () =>
      financeService.updateAccount(editingAccountId!, {
        name: editingAccountName.trim(),
        account_type: editingAccountType,
        default_currency_code: editingAccountCurrency,
        opening_balance: editingAccountOpeningBalance.trim() || '0',
        is_active: editingAccountIsActive,
      }),
    onSuccess: () => {
      setEditingAccountId(null);
      invalidateBalanceQueries();
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings() });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (publicId: string) => financeService.deleteAccount(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.accounts('master-config') });
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings() });
      if (editingAccountId === publicId) {
        setEditingAccountId(null);
      }
    },
  });

  const openAccountEditor = (account: (typeof accounts)[number]) => {
    setEditingAccountId(account.public_id);
    setEditingAccountName(account.name);
    setEditingAccountType(account.account_type);
    setEditingAccountCurrency(account.default_currency_code);
    setEditingAccountOpeningBalance(String(account.opening_balance ?? '0'));
    setEditingAccountIsActive(account.is_active);
    scrollEditorIntoView('master-account-editor');
  };

  const confirmDeleteAccount = () => {
    if (!accountPendingDelete) return;
    deleteAccountMutation.mutate(accountPendingDelete.publicId, {
      onSuccess: () => setAccountPendingDelete(null),
    });
  };

  return (
    <>
      <section
        data-testid="master-accounts-section"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Accounts and Wallets</h2>
        <p className="mt-1 text-sm text-slate-400">
          Use these for spending source selection, transfer flows, and investing account linkage.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-5">
          <Input
            data-testid="master-account-name"
            value={newAccountName}
            onChange={(e) => setNewAccountName(e.target.value)}
            placeholder="Account name"
          />
          <DropdownSelect
            testId="master-account-type"
            value={newAccountType}
            onChange={(value) =>
              setNewAccountType(value as 'bank' | 'brokerage' | 'wallet' | 'card' | 'gift_card')
            }
            options={accountTypeOptions}
            placeholder="Account type"
          />
          <DropdownSelect
            testId="master-account-currency"
            value={newAccountCurrency}
            onChange={setNewAccountCurrency}
            options={currencyOptions}
            placeholder="Default currency"
          />
          <Input
            data-testid="master-account-opening-balance"
            type="number"
            step="0.01"
            value={newAccountOpeningBalance}
            onChange={(e) => setNewAccountOpeningBalance(e.target.value)}
            placeholder="Initial balance"
            aria-label="Initial balance"
          />
          <Button
            data-testid="master-account-create"
            type="button"
            onClick={() => createAccountMutation.mutate()}
            disabled={
              createAccountMutation.isPending || !newAccountName.trim() || !newAccountCurrency
            }
          >
            {createAccountMutation.isPending ? 'Creating...' : 'Create Account'}
          </Button>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Initial balance is the balance before your first recorded entry in this account (negative
          allowed for cards). Changing it updates the live balance immediately.
        </p>

        {editingAccountId ? (
          <div
            data-testid="master-account-editor"
            className="mt-4 rounded-xl border border-slate-700 bg-slate-950/60 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Edit account</h3>
              <button
                type="button"
                onClick={() => setEditingAccountId(null)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-6">
              <Input
                data-testid="master-account-edit-name"
                value={editingAccountName}
                onChange={(e) => setEditingAccountName(e.target.value)}
                placeholder="Account name"
              />
              <DropdownSelect
                testId="master-account-edit-type"
                value={editingAccountType}
                onChange={(value) =>
                  setEditingAccountType(
                    value as 'bank' | 'brokerage' | 'wallet' | 'card' | 'gift_card',
                  )
                }
                options={accountTypeOptions}
                placeholder="Account type"
              />
              <DropdownSelect
                testId="master-account-edit-currency"
                value={editingAccountCurrency}
                onChange={setEditingAccountCurrency}
                options={currencyOptions}
                placeholder="Default currency"
              />
              <Input
                data-testid="master-account-edit-opening-balance"
                type="number"
                step="0.01"
                value={editingAccountOpeningBalance}
                onChange={(e) => setEditingAccountOpeningBalance(e.target.value)}
                placeholder="Initial balance"
                aria-label="Edit initial balance"
              />
              <DropdownSelect
                testId="master-account-edit-status"
                value={editingAccountIsActive ? 'active' : 'inactive'}
                onChange={(value) => setEditingAccountIsActive(value === 'active')}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                placeholder="Status"
              />
              <Button
                data-testid="master-account-save"
                type="button"
                onClick={() => updateAccountMutation.mutate()}
                disabled={
                  updateAccountMutation.isPending ||
                  !editingAccountName.trim() ||
                  !editingAccountCurrency
                }
              >
                {updateAccountMutation.isPending ? 'Saving...' : 'Save Account'}
              </Button>
              {updateAccountMutation.isError ? (
                <p className="text-sm text-rose-400">Failed to save account. Please try again.</p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm text-slate-300 min-w-[800px]">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Type</th>
                <th className="px-4 py-3 text-left font-medium">Currency</th>
                <th className="px-4 py-3 text-right font-medium">Initial balance</th>
                <th className="px-4 py-3 text-right font-medium">Edit</th>
                <th className="px-4 py-3 text-right font-medium">Delete</th>
                <th className="px-4 py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {accounts.map((account) => (
                <tr key={account.public_id} data-testid={`master-account-row-${account.public_id}`}>
                  <td className="px-4 py-3">{account.name}</td>
                  <td className="px-4 py-3">
                    <AccountTypeBadge type={account.account_type} />
                  </td>
                  <td className="px-4 py-3">
                    <CurrencyBadge code={account.default_currency_code} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-200">
                    {account.opening_balance ?? '0'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openAccountEditor(account)}
                      data-testid={`master-account-edit-${account.public_id}`}
                      className="inline-flex items-center rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                      title="Edit account"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setAccountPendingDelete({
                          publicId: account.public_id,
                          name: account.name,
                        })
                      }
                      disabled={deleteAccountMutation.isPending}
                      aria-label={`Delete account ${account.name}`}
                      title="Delete account"
                    >
                      <Trash2 className="h-4 w-4 text-slate-500 hover:text-rose-300" />
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <StatusBadge active={account.is_active} />
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-9 px-3"
                        onClick={() =>
                          toggleAccountActiveMutation.mutate({
                            publicId: account.public_id,
                            isActive: !account.is_active,
                          })
                        }
                        disabled={toggleAccountActiveMutation.isPending}
                      >
                        {account.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {accounts.length === 0 ? (
                <tr>
                  <td className="px-4 py-5 text-slate-400" colSpan={7}>
                    No accounts configured yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog
        open={!!accountPendingDelete}
        onOpenChange={(open) => !open && setAccountPendingDelete(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete account?</DialogTitle>
            <DialogDescription>
              {accountPendingDelete
                ? `Delete account "${accountPendingDelete.name}"? This cannot be undone.`
                : 'This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAccountPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="text-rose-300 hover:text-rose-200"
              onClick={confirmDeleteAccount}
              disabled={deleteAccountMutation.isPending}
            >
              {deleteAccountMutation.isPending ? 'Deleting...' : 'Delete account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
