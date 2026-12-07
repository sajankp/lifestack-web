import React from 'react';
import { Globe } from 'lucide-react';
import { formatCountryCode } from '../../utils/countryFormat';
import { formatCurrency as defaultFormatCurrency, toNumber } from '../../utils/numberFormat';
import type { LookthroughBucketRow } from '../../types/investing';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { InfoPopover } from './InfoPopover';

const COUNTRY_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#14b8a6', // teal
  '#94a3b8', // slate (Other / tail)
];

const DONUT_RADIUS = 60;
const CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const GAP = 3;
const MAX_VISIBLE_SLICES = 8;

const formatCountryLabel = (row: LookthroughBucketRow): string =>
  formatCountryCode(row.key, row.label);

interface CountrySplitCardProps {
  byCountry: LookthroughBucketRow[] | null | undefined;
  totalValue: number | string | null | undefined;
  currency?: string | null;
  currencyDisplayPreference: 'symbol' | 'code';
  formatCurrency?: (
    amount: number | string,
    currency?: string | null,
    currencyDisplay?: 'symbol' | 'code',
  ) => string;
}

export const CountrySplitCard: React.FC<CountrySplitCardProps> = ({
  byCountry,
  totalValue,
  currency,
  currencyDisplayPreference,
  formatCurrency = defaultFormatCurrency,
}) => {
  const portfolioTotal = toNumber(totalValue ?? 0);

  const positiveRows = (byCountry ?? [])
    .filter((row) => toNumber(row.value) > 0 && toNumber(row.pct) > 0)
    .map((row) => ({
      key: row.key,
      label: formatCountryLabel(row),
      value: toNumber(row.value),
      pct: toNumber(row.pct),
    }));

  const slices = (() => {
    if (positiveRows.length <= MAX_VISIBLE_SLICES) {
      return positiveRows.map((row, idx) => ({
        ...row,
        color: COUNTRY_COLORS[idx % COUNTRY_COLORS.length],
      }));
    }
    const head = positiveRows.slice(0, MAX_VISIBLE_SLICES - 1);
    const tail = positiveRows.slice(MAX_VISIBLE_SLICES - 1);
    const tailValue = tail.reduce((sum, r) => sum + r.value, 0);
    const tailPct = tail.reduce((sum, r) => sum + r.pct, 0);
    return [
      ...head.map((row, idx) => ({
        ...row,
        color: COUNTRY_COLORS[idx % COUNTRY_COLORS.length],
      })),
      {
        key: 'other_countries',
        label: `Other (${tail.length})`,
        value: tailValue,
        pct: tailPct,
        color: '#94a3b8',
      },
    ];
  })();

  const hasData = slices.length > 0 && portfolioTotal > 0;

  return (
    <Card data-testid="country-split-card" className="p-5">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <CardTitle>Country Split</CardTitle>
              <InfoPopover
                title="Country Split"
                testId="country-split-info-trigger"
                settingsTo="/settings/instruments"
                settingsLabel="Manage instruments & constituents"
                description={
                  <p>
                    Maps direct stocks and underlying fund constituents by company country code on
                    a <strong className="text-slate-100">Holdings Value</strong> basis (excluding
                    idle cash). Positions missing country metadata appear under Not itemised.
                  </p>
                }
              />
            </div>
            <CardDescription>Look-through exposure by company country</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-3">
        {!hasData ? (
          <div className="rounded-xl border border-slate-700/30 bg-slate-900/30 p-6 text-center text-xs text-slate-400">
            No country exposure data
          </div>
        ) : (
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative flex-shrink-0 h-44 w-44">
              <svg className="h-full w-full" viewBox="0 0 160 160" data-testid="country-donut">
                {(() => {
                  return slices.reduce(
                    (acc: { circles: React.ReactNode[]; accumulatedPct: number }, slice) => {
                      const slicePct = slice.pct / 100;
                      const dash = Math.max(
                        0,
                        slicePct * CIRCUMFERENCE - (slices.length > 1 ? GAP : 0),
                      );
                      const offset = -(acc.accumulatedPct * CIRCUMFERENCE);
                      return {
                        circles: [
                          ...acc.circles,
                          <circle
                            key={slice.key}
                            cx={80}
                            cy={80}
                            r={DONUT_RADIUS}
                            fill="transparent"
                            stroke={slice.color}
                            strokeWidth="16"
                            strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 80 80)"
                          >
                            <title>{`${slice.label}: ${slice.pct.toFixed(1)}%`}</title>
                          </circle>,
                        ],
                        accumulatedPct: acc.accumulatedPct + slicePct,
                      };
                    },
                    { circles: [] as React.ReactNode[], accumulatedPct: 0 },
                  ).circles;
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Holdings Value
                </span>
                <span
                  data-testid="country-center-value"
                  className="text-sm font-extrabold text-white text-center px-2 truncate max-w-[130px]"
                >
                  {currency
                    ? formatCurrency(portfolioTotal, currency, currencyDisplayPreference)
                    : '—'}
                </span>
              </div>
            </div>

            <div className="w-full min-w-0 flex-1 space-y-2">
              {slices.map((slice) => (
                <div
                  key={slice.key}
                  className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate font-medium text-slate-200">{slice.label}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <span className="font-semibold text-white">{slice.pct.toFixed(1)}%</span>
                    {currency ? (
                      <span className="ml-2 text-slate-400">
                        {formatCurrency(slice.value, currency, currencyDisplayPreference)}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
