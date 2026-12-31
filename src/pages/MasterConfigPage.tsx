import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ChevronDown } from 'lucide-react';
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

// Mobile-first grouped sections
const SETTINGS_GROUPS = [
  {
    id: 'account-security',
    label: 'Account & Security',
    tabs: ['preferences', 'security', 'currency'] as SettingsTab[],
  },
  {
    id: 'finance-investing',
    label: 'Finance & Investing',
    tabs: ['accounts', 'categories', 'instruments'] as SettingsTab[],
  },
  {
    id: 'reports-tax',
    label: 'Reports & Tax',
    tabs: ['summaries', 'tax'] as SettingsTab[],
  },
  {
    id: 'system',
    label: 'System',
    tabs: ['danger'] as SettingsTab[],
  },
] as const;

export const MasterConfigPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const pathTab = SETTINGS_ROUTE_TABS[location.pathname.slice('/settings/'.length)];
  const legacyTab =
    requestedTab && requestedTab in SETTINGS_TAB_ROUTES ? (requestedTab as SettingsTab) : null;
  const activeSettingsTab = pathTab ?? legacyTab ?? 'currency';
  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>({
    'account-security': true,
    'finance-investing': true,
    'reports-tax': true,
    system: true,
  });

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

  const isActiveTab = (tab: SettingsTab) => tab === activeSettingsTab;

  const handleTabSelect = (tab: SettingsTab) => {
    navigate(`/settings/${SETTINGS_TAB_ROUTES[tab]}`);
  };

  return (
    <PageShell className="space-y-6">
      <PageHero
        title="Settings"
        subtitle="Manage your preferences and shared setup for spending and investing."
      />

      {/* Desktop: Horizontal tabs */}
      <div className="hidden md:block">
        <Tabs
          value={activeSettingsTab}
          onValueChange={(value) =>
            navigate(`/settings/${SETTINGS_TAB_ROUTES[value as SettingsTab]}`)
          }
        >
          <TabsList>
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
      </div>

      {/* Mobile: Grouped accordion sections */}
      <div className="md:hidden space-y-4">
        {SETTINGS_GROUPS.map((group) => (
          <section
            key={group.id}
            className="rounded-2xl border border-slate-700/50 bg-slate-900/50 overflow-hidden"
            data-testid={`settings-group-${group.id}`}
          >
            <button
              type="button"
              onClick={() =>
                setExpandedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
              }
              className="w-full flex items-center justify-between px-4 py-3 text-left"
              aria-expanded={expandedGroups[group.id]}
            >
              <h3 className="text-base font-semibold text-white">{group.label}</h3>
              <ChevronDown
                className={`h-5 w-5 text-slate-400 transition-transform ${
                  expandedGroups[group.id] ? 'rotate-180' : ''
                }`}
              />
            </button>
            {expandedGroups[group.id] && (
              <div className="px-4 pb-4 space-y-3 border-t border-slate-800">
                {group.tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleTabSelect(tab)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActiveTab(tab)
                        ? 'bg-cyan-500/10 text-cyan-300'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                    data-testid={`settings-tab-${tab}-mobile`}
                  >
                    <span>{SETTINGS_TAB_LABELS[tab]}</span>
                    {isActiveTab(tab) && (
                      <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </PageShell>
  );
};
