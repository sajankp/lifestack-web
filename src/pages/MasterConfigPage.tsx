import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { AccountsSettingsTab } from '../components/settings/AccountsSettingsTab';
import { CategoriesSettingsTab } from '../components/settings/CategoriesSettingsTab';
import { CurrencySettingsTab } from '../components/settings/CurrencySettingsTab';
import { DangerSettingsTab } from '../components/settings/DangerSettingsTab';
import { InstrumentsSettingsTab } from '../components/settings/InstrumentsSettingsTab';
import { PreferencesSettingsTab } from '../components/settings/PreferencesSettingsTab';
import { SecuritySettingsTab } from '../components/settings/SecuritySettingsTab';
import { SummariesSettingsTab } from '../components/settings/SummariesSettingsTab';
import { TaxProfileForm } from '../components/settings/TaxProfileForm';
import { PageHero } from '../components/layout/PageHero';
import { PageShell } from '../components/layout/PageShell';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';

const SETTINGS_TABS = [
  'preferences',
  'security',
  'currency',
  'accounts',
  'categories',
  'instruments',
  'summaries',
  'tax',
  'danger',
] as const;
type SettingsTab = (typeof SETTINGS_TABS)[number];

const SETTINGS_TAB_ROUTES: Record<SettingsTab, string> = {
  preferences: 'preferences',
  security: 'security',
  currency: 'currency',
  accounts: 'accounts',
  categories: 'categories',
  instruments: 'instruments',
  summaries: 'summaries',
  tax: 'tax',
  danger: 'danger',
};

const SETTINGS_ROUTE_TABS: Record<string, SettingsTab> = Object.fromEntries(
  Object.entries(SETTINGS_TAB_ROUTES).map(([tab, route]) => [route, tab]),
) as Record<string, SettingsTab>;

const SETTINGS_TAB_LABELS: Record<SettingsTab, string> = {
  preferences: 'Preferences',
  security: 'Security & sign-in',
  currency: 'Currency & Display',
  accounts: 'Accounts',
  categories: 'Categories & Groups',
  instruments: 'Instruments & Asset Classes',
  summaries: 'Weekly Summaries',
  tax: 'Capital Gains Tax',
  danger: 'Danger zone',
};

const SETTINGS_GROUPS = [
  { label: 'Account & Security', tabs: ['preferences', 'security', 'currency'] },
  { label: 'Finance & Investing', tabs: ['accounts', 'categories', 'instruments'] },
  { label: 'Reports & Tax', tabs: ['summaries', 'tax'] },
  { label: 'System', tabs: ['danger'] },
] as const satisfies readonly { label: string; tabs: readonly SettingsTab[] }[];

export const MasterConfigPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const pathTab = SETTINGS_ROUTE_TABS[location.pathname.slice('/settings/'.length)];
  const legacyTab =
    requestedTab && requestedTab in SETTINGS_TAB_ROUTES ? (requestedTab as SettingsTab) : null;
  const activeSettingsTab = pathTab ?? legacyTab ?? 'currency';

  React.useEffect(() => {
    if (requestedTab && (SETTINGS_TABS as readonly string[]).includes(requestedTab)) {
      const params = new URLSearchParams(location.search);
      params.delete('tab');
      navigate(
        `/settings/${SETTINGS_TAB_ROUTES[legacyTab ?? 'currency']}${
          params.toString() ? `?${params}` : ''
        }`,
        {
          replace: true,
        },
      );
    }
  }, [location.search, navigate, requestedTab, legacyTab]);

  React.useEffect(() => {
    const isSettingsRoot = location.pathname === '/settings' || location.pathname === '/settings/';
    const isUnknownSettingsBranch = location.pathname.startsWith('/settings/') && !pathTab;
    if (!isSettingsRoot && !isUnknownSettingsBranch) return;
    const params = new URLSearchParams(location.search);
    params.delete('tab');
    navigate(
      `/settings/${SETTINGS_TAB_ROUTES[legacyTab ?? 'currency']}${
        params.toString() ? `?${params}` : ''
      }`,
      {
        replace: true,
      },
    );
  }, [legacyTab, location.pathname, location.search, navigate, pathTab]);

  const renderTabContent = (tab: SettingsTab) => {
    switch (tab) {
      case 'preferences':
        return <PreferencesSettingsTab key={tab} />;
      case 'security':
        return <SecuritySettingsTab key={tab} />;
      case 'currency':
        return <CurrencySettingsTab key={tab} />;
      case 'accounts':
        return <AccountsSettingsTab key={tab} />;
      case 'categories':
        return <CategoriesSettingsTab key={tab} />;
      case 'instruments':
        return <InstrumentsSettingsTab key={tab} />;
      case 'summaries':
        return <SummariesSettingsTab key={tab} />;
      case 'tax':
        return <TaxProfileForm key={tab} />;
      case 'danger':
        return <DangerSettingsTab key={tab} />;
    }
  };

  const handleTabSelect = (tab: SettingsTab) => {
    navigate(`/settings/${SETTINGS_TAB_ROUTES[tab]}`);
  };

  return (
    <PageShell className="space-y-6">
      <PageHero
        title="Settings"
        subtitle="Manage your preferences and shared setup for spending and investing."
      />

      <Tabs
        value={activeSettingsTab}
        onValueChange={(value) => handleTabSelect(value as SettingsTab)}
      >
        <label className="block md:hidden">
          <span className="mb-1.5 block text-sm font-medium text-slate-300">Settings section</span>
          <select
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-base text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            value={activeSettingsTab}
            onChange={(event) => handleTabSelect(event.target.value as SettingsTab)}
          >
            {SETTINGS_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.tabs.map((tab) => (
                  <option key={tab} value={tab}>
                    {SETTINGS_TAB_LABELS[tab]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <TabsList className="hidden md:inline-flex" aria-label="Settings sections">
          {SETTINGS_TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab} data-testid={`settings-tab-${tab}`}>
              {SETTINGS_TAB_LABELS[tab]}
            </TabsTrigger>
          ))}
        </TabsList>

        {SETTINGS_TABS.map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-6">
            {renderTabContent(tab)}
          </TabsContent>
        ))}
      </Tabs>
    </PageShell>
  );
};
