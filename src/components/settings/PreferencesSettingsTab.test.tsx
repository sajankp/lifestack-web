import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PreferencesSettingsTab } from './PreferencesSettingsTab';

describe('PreferencesSettingsTab', () => {
  it('contains the workspace-scoped capture launcher preference', () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <PreferencesSettingsTab />
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('settings-capture-launcher-toggle')).toBeInTheDocument();
  });
});
