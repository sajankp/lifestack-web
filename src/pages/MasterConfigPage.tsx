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

  return (
    <PageShell className="space-y-6">
      <PageHero
        title="Settings"
        subtitle="Manage your preferences and shared setup for spending and investing."
      />

      <Tabs
        value={activeSettingsTab}
        onValueChange={(value) =>
          navigate(`/settings/${SETTINGS_TAB_ROUTES[value as SettingsTab]}`)
        }
      >
        <TabsList>
          <TabsTrigger value="preferences" data-testid="settings-tab-preferences">
            Preferences
          </TabsTrigger>
          <TabsTrigger value="security" data-testid="settings-tab-security">
            Security & sign-in
          </TabsTrigger>
          <TabsTrigger value="currency" data-testid="settings-tab-currency">
            Currency & Display
          </TabsTrigger>
          <TabsTrigger value="accounts" data-testid="settings-tab-accounts">
            Accounts
          </TabsTrigger>
          <TabsTrigger value="categories" data-testid="settings-tab-categories">
            Categories & Groups
          </TabsTrigger>
          <TabsTrigger value="instruments" data-testid="settings-tab-instruments">
            Instruments & Asset Classes
          </TabsTrigger>
          <TabsTrigger value="summaries" data-testid="settings-tab-summaries">
            Weekly Summaries
          </TabsTrigger>
          <TabsTrigger value="tax" data-testid="settings-tab-tax">
            Capital Gains Tax
          </TabsTrigger>
          <TabsTrigger value="danger" data-testid="settings-tab-danger">
            Danger zone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preferences" className="space-y-6">
          <PreferencesSettingsTab />
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <SecuritySettingsTab />
        </TabsContent>

        <TabsContent value="currency" className="space-y-6">
          <CurrencySettingsTab />
        </TabsContent>

        <TabsContent value="accounts" className="space-y-6">
          <AccountsSettingsTab />
        </TabsContent>

        <TabsContent value="categories" className="space-y-6">
          <CategoriesSettingsTab />
        </TabsContent>

        <TabsContent value="instruments" className="space-y-6">
          <InstrumentsSettingsTab />
        </TabsContent>

        <TabsContent value="summaries" className="space-y-6">
          <SummariesSettingsTab />
        </TabsContent>

        <TabsContent value="tax" className="space-y-6">
          <TaxProfileForm />
        </TabsContent>

        <TabsContent value="danger" className="space-y-6">
          <DangerSettingsTab />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
};
