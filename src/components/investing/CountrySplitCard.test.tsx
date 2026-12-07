import { render, screen } from '@testing-library/react';
import { CountrySplitCard } from './CountrySplitCard';

describe('CountrySplitCard', () => {
  it('renders country split donut and rows with readable names and currency values', () => {
    render(
      <CountrySplitCard
        byCountry={[
          { key: 'IN', label: 'IN', value: '60000.00', pct: '60.00' },
          { key: 'US', label: 'US', value: '30000.00', pct: '30.00' },
          { key: 'Unknown', label: 'Unknown', value: '5000.00', pct: '5.00' },
          { key: 'not_itemised', label: 'Not itemised', value: '5000.00', pct: '5.00' },
        ]}
        totalValue="100000.00"
        currency="USD"
        currencyDisplayPreference="symbol"
      />,
    );

    expect(screen.getByTestId('country-split-card')).toBeInTheDocument();
    expect(screen.getByText('Country Split')).toBeInTheDocument();
    expect(screen.getByText('India')).toBeInTheDocument();
    expect(screen.getByText('United States')).toBeInTheDocument();
    expect(screen.getByText('Unknown')).toBeInTheDocument();
    expect(screen.getByText('Not itemised')).toBeInTheDocument();
    expect(screen.getByText('60.0%')).toBeInTheDocument();
    expect(screen.getByText('$60,000.00')).toBeInTheDocument();
    expect(screen.getByTestId('country-center-value')).toHaveTextContent('$100,000.00');
  });

  it('renders empty state when there is no country exposure', () => {
    render(
      <CountrySplitCard
        byCountry={[]}
        totalValue="0.00"
        currency="USD"
        currencyDisplayPreference="symbol"
      />,
    );

    expect(screen.getByText('No country exposure data')).toBeInTheDocument();
    expect(screen.queryByTestId('country-donut')).not.toBeInTheDocument();
  });
});
