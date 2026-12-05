import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { queryKeys } from '../../lib/queryKeys';
import { financeService } from '../../services/finance';
import { DropdownSelect } from '../DropdownSelect';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { ToggleSwitch } from '../ui/toggle-switch';

const currencyDisplayPreferenceOptions = [
  { value: 'symbol', label: 'Symbol first ($1,250.00)' },
  { value: 'code', label: 'Code first (USD 1,250.00)' },
] as const;
const userDisplayPreferenceOptions = [
  { value: 'symbol', label: 'Override: Symbol first' },
  { value: 'code', label: 'Override: Code first' },
] as const;
const localeOptions = [
  { value: 'en-US', label: 'US (1,234,567.89)' },
  { value: 'en-IN', label: 'India (12,34,567.89)' },
  { value: 'en-GB', label: 'UK (1,234,567.89)' },
] as const;
const userLocaleOverrideOptions = [
  { value: 'en-US', label: 'Override: US (1,234,567.89)' },
  { value: 'en-IN', label: 'Override: India (12,34,567.89)' },
  { value: 'en-GB', label: 'Override: UK (1,234,567.89)' },
] as const;
const decimalPlacesOptions = [
  { value: '0', label: '0 decimal places' },
  { value: '2', label: '2 decimal places' },
] as const;

export const CurrencySettingsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const { activeWorkspace: currentWorkspace } = useActiveWorkspace(true);
  const activeWorkspaceId = currentWorkspace?.public_id;

  const [reportingCurrency, setReportingCurrency] = useState('');
  const [defaultSpendingAccountId, setDefaultSpendingAccountId] = useState('');
  const [lookthroughMinWeightPct, setLookthroughMinWeightPct] = useState('0.5');
  const [currencyDisplayPreference, setCurrencyDisplayPreference] = useState<'symbol' | 'code'>(
    'symbol',
  );
  const [locale, setLocale] = useState('en-US');
  const [decimalPlaces, setDecimalPlaces] = useState('2');
  const [userReportingCurrencyOverride, setUserReportingCurrencyOverride] = useState('');
  const [userDisplayPreferenceOverride, setUserDisplayPreferenceOverride] = useState('');
  const [userLocaleOverride, setUserLocaleOverride] = useState('');
  const [userDecimalPlacesOverride, setUserDecimalPlacesOverride] = useState('');
  const [showLauncher, setShowLauncher] = useState(true);

  const handleToggleLauncher = (checked: boolean) => {
    setShowLauncher(checked);
    if (activeWorkspaceId) {
      window.localStorage.setItem(
        `lifestack:show-capture-launcher:${activeWorkspaceId}`,
        String(checked),
      );
      window.dispatchEvent(new Event('lifestack:show-capture-launcher-change'));
    }
  };

  React.useEffect(() => {
    if (activeWorkspaceId) {
      setShowLauncher(
        window.localStorage.getItem(`lifestack:show-capture-launcher:${activeWorkspaceId}`) !==
          'false',
      );
    }
  }, [activeWorkspaceId]);

  const { data: currencies = [] } = useQuery({
    queryKey: queryKeys.finance.currencies('master-config'),
    queryFn: () => financeService.getCurrencies(),
  });
  const { data: accountsResponse } = useQuery({
    queryKey: queryKeys.finance.accounts('master-config'),
    queryFn: () => financeService.getAccounts(200, 0),
  });
  const { data: settings } = useQuery({
    queryKey: queryKeys.finance.settings('master-config'),
    queryFn: () => financeService.getSettings(),
  });
  const { data: userSettings } = useQuery({
    queryKey: queryKeys.finance.settings('user'),
    queryFn: () => financeService.getUserSettings(),
  });

  React.useEffect(() => {
    setReportingCurrency(settings?.reporting_currency_code ?? '');
    setCurrencyDisplayPreference(settings?.currency_display_preference ?? 'symbol');
    setLookthroughMinWeightPct(String(settings?.lookthrough_min_weight_pct ?? '0.5'));
    setDefaultSpendingAccountId(settings?.default_spending_account_id ?? '');
    setLocale(settings?.locale ?? 'en-US');
    setDecimalPlaces(String(settings?.decimal_places ?? 2));
  }, [
    settings?.reporting_currency_code,
    settings?.currency_display_preference,
    settings?.lookthrough_min_weight_pct,
    settings?.default_spending_account_id,
    settings?.locale,
    settings?.decimal_places,
  ]);

  React.useEffect(() => {
    setUserReportingCurrencyOverride(userSettings?.reporting_currency_override_code ?? '');
    setUserDisplayPreferenceOverride(userSettings?.currency_display_preference_override ?? '');
    setUserLocaleOverride(userSettings?.locale_override ?? '');
    setUserDecimalPlacesOverride(
      userSettings?.decimal_places_override != null
        ? String(userSettings.decimal_places_override)
        : '',
    );
  }, [
    userSettings?.reporting_currency_override_code,
    userSettings?.currency_display_preference_override,
    userSettings?.locale_override,
    userSettings?.decimal_places_override,
  ]);

  const currencyOptions = useMemo(
    () =>
      currencies.map((currency) => ({
        value: currency.code,
        label: `${currency.code} ${currency.symbol ?? ''}`.trim(),
      })),
    [currencies],
  );

  const defaultSpendingAccountOptions = useMemo(
    () =>
      (accountsResponse?.items ?? [])
        .filter((account) => account.is_active && account.account_type !== 'brokerage')
        .map((account) => ({
          value: account.public_id,
          label: `${account.name} (${account.account_type.replace('_', ' ')})`,
        })),
    [accountsResponse?.items],
  );

  const updateSettingsMutation = useMutation({
    mutationFn: () =>
      financeService.updateSettings({
        reporting_currency_code: reportingCurrency || null,
        lookthrough_min_weight_pct: lookthroughMinWeightPct,
        currency_display_preference: currencyDisplayPreference,
        default_spending_account_id: defaultSpendingAccountId || null,
        locale: locale as 'en-US' | 'en-IN' | 'en-GB',
        decimal_places: Number(decimalPlaces),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings() });
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings('master-config') });
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings('workspace') });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.summary() });
    },
  });

  const updateUserSettingsMutation = useMutation({
    mutationFn: () =>
      financeService.updateUserSettings({
        reporting_currency_override_code: userReportingCurrencyOverride || null,
        currency_display_preference_override:
          userDisplayPreferenceOverride === ''
            ? null
            : (userDisplayPreferenceOverride as 'symbol' | 'code'),
        locale_override:
          userLocaleOverride === '' ? null : (userLocaleOverride as 'en-US' | 'en-IN' | 'en-GB'),
        decimal_places_override:
          userDecimalPlacesOverride === '' ? null : Number(userDecimalPlacesOverride),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.settings('user') });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.summary() });
      queryClient.invalidateQueries({ queryKey: queryKeys.investing.all });
    },
  });

  return (
    <>
      <section
        data-testid="master-workspace-settings"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Workspace Currency</h2>
        <p className="mt-1 text-sm text-slate-400">
          This reporting currency drives default display in dashboard and spending. Investing still
          supports native multi-currency holdings.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,1fr,auto]">
          <DropdownSelect
            testId="master-workspace-currency"
            value={reportingCurrency}
            onChange={setReportingCurrency}
            options={currencyOptions}
            placeholder="Select reporting currency"
            clearLabel="Unset reporting currency"
          />
          <DropdownSelect
            testId="master-workspace-display-preference"
            value={currencyDisplayPreference}
            onChange={(value) => setCurrencyDisplayPreference(value as 'symbol' | 'code')}
            options={currencyDisplayPreferenceOptions}
            placeholder="Display preference"
          />
          <Button
            data-testid="master-workspace-save"
            type="button"
            onClick={() => updateSettingsMutation.mutate()}
            disabled={updateSettingsMutation.isPending}
          >
            {updateSettingsMutation.isPending
              ? 'Saving workspace settings...'
              : 'Save workspace settings'}
          </Button>
        </div>
        <div className="mt-4 border-t border-slate-800 pt-4">
          <Label className="text-sm text-slate-300">Number formatting</Label>
          <p className="mt-1 text-xs text-slate-500">
            Locale controls digit grouping app-wide (India uses 1,00,000-style grouping).
          </p>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,1fr,auto] max-w-lg">
            <DropdownSelect
              testId="master-workspace-locale"
              value={locale}
              onChange={setLocale}
              options={localeOptions}
              placeholder="Locale"
            />
            <DropdownSelect
              testId="master-workspace-decimal-places"
              value={decimalPlaces}
              onChange={setDecimalPlaces}
              options={decimalPlacesOptions}
              placeholder="Decimal places"
            />
            <p className="self-center text-xs text-slate-500 sm:col-span-3">
              Locale and decimal changes are included with workspace settings.
            </p>
          </div>
        </div>
        <div className="mt-4 border-t border-slate-800 pt-4">
          <Label className="text-sm text-slate-300">Default spending account</Label>
          <p className="mt-1 text-xs text-slate-500">
            New spending transactions use this account when none is picked on the form.
          </p>
          <div className="mt-2 max-w-sm">
            <DropdownSelect
              testId="master-default-spending-account"
              value={defaultSpendingAccountId}
              onChange={setDefaultSpendingAccountId}
              options={defaultSpendingAccountOptions}
              placeholder="No default"
              clearLabel="No default"
              showSearch
            />
          </div>
        </div>
      </section>

      <section
        data-testid="master-investing-settings"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Investing</h2>
        <p className="mt-1 text-sm text-slate-400">
          Constituents below this portfolio weight are hidden from detail lists only. Totals,
          concentration, and overlap calculations still use every constituent.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,auto] max-w-md">
          <label className="space-y-1 text-sm text-slate-300">
            <span>Minimum constituent weight (%)</span>
            <input
              data-testid="master-lookthrough-threshold"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={lookthroughMinWeightPct}
              onChange={(event) => setLookthroughMinWeightPct(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-slate-100"
            />
          </label>
          <p className="self-end text-xs text-slate-500">Included with workspace settings.</p>
        </div>
      </section>

      <section
        data-testid="master-capture-settings"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Capture Launcher</h2>
        <p className="mt-1 text-sm text-slate-400">
          Control the visibility of the floating quick-capture launcher.
        </p>
        <div className="mt-4 max-w-sm">
          <ToggleSwitch
            testId="settings-capture-launcher-toggle"
            checked={showLauncher}
            onChange={handleToggleLauncher}
            label="Show floating capture launcher"
          />
        </div>
      </section>

      <section
        data-testid="master-user-overrides"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">My Display Overrides</h2>
        <p className="mt-1 text-sm text-slate-400">
          Optional per-user overrides. Leave blank to inherit workspace defaults.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,1fr,auto]">
          <DropdownSelect
            testId="master-user-currency-override"
            value={userReportingCurrencyOverride}
            onChange={setUserReportingCurrencyOverride}
            options={currencyOptions}
            placeholder="Inherit workspace currency"
            clearLabel="Inherit workspace currency"
          />
          <DropdownSelect
            testId="master-user-display-override"
            value={userDisplayPreferenceOverride}
            onChange={setUserDisplayPreferenceOverride}
            options={userDisplayPreferenceOptions}
            placeholder="Inherit workspace display style"
            clearLabel="Inherit workspace display style"
          />
          <p className="self-center text-xs text-slate-500 sm:col-span-3">
            Both override rows are saved together below.
          </p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,1fr,auto]">
          <DropdownSelect
            testId="master-user-locale-override"
            value={userLocaleOverride}
            onChange={setUserLocaleOverride}
            options={userLocaleOverrideOptions}
            placeholder="Inherit workspace locale"
            clearLabel="Inherit workspace locale"
          />
          <DropdownSelect
            testId="master-user-decimal-places-override"
            value={userDecimalPlacesOverride}
            onChange={setUserDecimalPlacesOverride}
            options={decimalPlacesOptions}
            placeholder="Inherit workspace decimal places"
            clearLabel="Inherit workspace decimal places"
          />
          <div className="flex justify-end sm:col-span-3">
            <Button
              data-testid="master-user-save-override"
              type="button"
              onClick={() => updateUserSettingsMutation.mutate()}
              disabled={updateUserSettingsMutation.isPending}
            >
              {updateUserSettingsMutation.isPending ? 'Saving overrides...' : 'Save overrides'}
            </Button>
          </div>
        </div>
        {userSettings ? (
          <p className="mt-3 text-xs text-slate-500">
            Effective now: {userSettings.effective_reporting_currency_code ?? 'Unconfigured'} /{' '}
            {userSettings.effective_currency_display_preference} / {userSettings.effective_locale}{' '}
            / {userSettings.effective_decimal_places} decimals
          </p>
        ) : null}
      </section>
    </>
  );
};
