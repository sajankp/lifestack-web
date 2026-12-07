import React from 'react';
import { PieChart } from 'lucide-react';
import { formatCurrency as defaultFormatCurrency, toNumber } from '../../utils/numberFormat';
import type { LookthroughThemeRow, ThemeWeight } from '../../types/investing';
import { themeLabel } from '../../utils/themeLabel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { InfoPopover } from './InfoPopover';

const ALLOCATION_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#64748b', // slate
];

const DONUT_RADIUS = 60;
const CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const GAP = 3;

// Accept both array (allocation API) and record (legacy/unit-test input)
type ThemeWeightsInput = ThemeWeight[] | Record<string, number | string>;

interface ThemeSplitCardProps {
  byTheme?: LookthroughThemeRow[] | null;
  unthemedValue?: number | string | null;
  totalValue?: number | string | null;
  currency?: string | null;
  currencyDisplayPreference?: 'symbol' | 'code';
  formatCurrency?: (
    amount: number | string,
    currency?: string | null,
    currencyDisplay?: 'symbol' | 'code',
  ) => string;
  themeWeights?: ThemeWeightsInput;
}

interface Slice {
  theme: string;
  value: number | null;
  pct: number;
  donutShare: number;
  color: string;
}

const ThemeSplitTitle: React.FC = () => (
  <div>
    <div className="flex items-center gap-1.5">
      <CardTitle>Theme Split</CardTitle>
      <InfoPopover
        title="Theme Split vs Sectors"
        testId="theme-split-info-trigger"
        settingsTo="/settings/instruments"
        settingsLabel="Manage instruments & holdings"
        description={
          <>
            <p>
              <strong className="text-slate-100">Themes</strong> track your custom thesis tags on
              holdings (for example, <em>US equities</em> or <em>Semis &amp; AI</em>). Because one
              holding can have multiple tags, totals can exceed 100%, and untagged holdings sit
              under Untagged.
            </p>
            <p>
              <strong className="text-slate-100">Sectors</strong> (in Portfolio Allocation) classify
              each underlying company by GICS industry via look-through and always sum to 100%.
            </p>
          </>
        }
      />
    </div>
    <CardDescription>Portfolio weight by investment theme</CardDescription>
  </div>
);

export const ThemeSplitCard: React.FC<ThemeSplitCardProps> = ({
  byTheme,
  unthemedValue,
  totalValue,
  currency,
  currencyDisplayPreference = 'symbol',
  formatCurrency = defaultFormatCurrency,
  themeWeights,
}) => {
  const isLiveMode = byTheme !== undefined;

  if (isLiveMode) {
    const portfolioTotal = toNumber(totalValue ?? 0);
    const untaggedAmount = toNumber(unthemedValue ?? 0);
    const untaggedPct = portfolioTotal > 0 ? (untaggedAmount / portfolioTotal) * 100 : 0;

    const liveRows = (byTheme ?? [])
      .filter((row) => toNumber(row.value) > 0 || toNumber(row.pct) > 0)
      .map((row, idx) => ({
        theme: themeLabel(row.theme || ''),
        value: toNumber(row.value),
        pct: toNumber(row.pct),
        color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
      }))
      .sort((a, b) => b.pct - a.pct);

    const sumPct = liveRows.reduce((acc, r) => acc + r.pct, 0);
    const sliceDenominator = Math.max(sumPct, 100);
    const slices: Slice[] = liveRows.map((row) => ({
      ...row,
      donutShare: sliceDenominator > 0 ? row.pct / sliceDenominator : 0,
    }));

    if (slices.length === 0) {
      return (
        <Card data-testid="theme-split-card" className="p-5">
          <CardHeader>
            <CardTitle>Theme Split</CardTitle>
            <CardDescription>Portfolio weight by investment theme</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-slate-700/30 bg-slate-900/30 p-6 text-center text-xs text-slate-400">
              No theme tags assigned — tag holdings via Settings or MCP.
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card data-testid="theme-split-card" className="p-5">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-400">
              <PieChart className="h-5 w-5" />
            </div>
            <ThemeSplitTitle />
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Tagged total
            </div>
            <div className="text-xl font-bold text-white" data-testid="theme-total-pct">
              {sumPct.toFixed(1)}%
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-3">
          {sumPct > 100.5 ? (
            <p className="mb-3 text-xs text-slate-400">
              Holdings with multiple tags count toward each theme (totals can exceed 100%).
            </p>
          ) : null}
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative flex-shrink-0 h-44 w-44">
              <svg className="h-full w-full" viewBox="0 0 160 160">
                {(() => {
                  return slices.reduce(
                    (acc: { circles: React.ReactNode[]; accumulatedShare: number }, slice) => {
                      const dash = Math.max(
                        0,
                        slice.donutShare * CIRCUMFERENCE - (slices.length > 1 ? GAP : 0),
                      );
                      const offset = -(acc.accumulatedShare * CIRCUMFERENCE);
                      return {
                        circles: [
                          ...acc.circles,
                          <circle
                            key={slice.theme}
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
                            <title>{`${slice.theme}: ${slice.pct.toFixed(1)}%`}</title>
                          </circle>,
                        ],
                        accumulatedShare: acc.accumulatedShare + slice.donutShare,
                      };
                    },
                    { circles: [] as React.ReactNode[], accumulatedShare: 0 },
                  ).circles;
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  {currency ? 'Holdings' : 'Tagged'}
                </span>
                <span
                  className="text-sm font-extrabold text-white text-center px-2 truncate max-w-[130px]"
                  data-testid="theme-center-value"
                >
                  {currency
                    ? formatCurrency(portfolioTotal, currency, currencyDisplayPreference)
                    : `${sumPct.toFixed(1)}%`}
                </span>
              </div>
            </div>

            <div className="w-full min-w-0 flex-1 space-y-2">
              {slices.map((slice) => (
                <div
                  key={slice.theme}
                  className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 transition-colors"
                  data-testid={`theme-row-${slice.theme.replace(/\s+/g, '-')}`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate font-medium text-slate-200">{slice.theme}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <span className="font-semibold text-white">{slice.pct.toFixed(1)}%</span>
                    {currency && slice.value !== null ? (
                      <span className="ml-2 text-slate-400">
                        {formatCurrency(slice.value, currency, currencyDisplayPreference)}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
              {untaggedAmount > 0 ? (
                <div
                  className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900/20 border border-slate-800/40 text-slate-400"
                  data-testid="theme-untagged"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full bg-slate-500" />
                    <span className="truncate font-medium">Untagged</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <span className="font-semibold text-slate-300">{untaggedPct.toFixed(1)}%</span>
                    {currency ? (
                      <span className="ml-2 text-slate-400">
                        {formatCurrency(untaggedAmount, currency, currencyDisplayPreference)}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Legacy / explicit weights mode (retained for existing unit tests; supports 0..1 or 0..100).
  const rawWeightsArray = Array.isArray(themeWeights)
    ? themeWeights
    : Object.entries(themeWeights ?? {}).map(([theme, weight]) => ({ theme, weight }));

  const rawValues = rawWeightsArray.map((t) => toNumber(t.weight)).filter((w) => w > 0);
  const rawTotal = rawValues.reduce((acc, w) => acc + w, 0);
  const maxRaw = rawValues.length ? Math.max(...rawValues) : 0;
  const scale = rawTotal > 0 && maxRaw <= 1 && rawTotal <= 1.01 ? 100 : 1;

  const totalWeight = rawTotal * scale;
  const hasData = totalWeight > 0;

  const slices: Slice[] = hasData
    ? rawWeightsArray
        .filter((t) => toNumber(t.weight) > 0)
        .map((t, idx) => {
          const weight = toNumber(t.weight) * scale;
          const pct = (weight / totalWeight) * 100;
          return {
            theme: themeLabel(t.theme || ''),
            value: null,
            pct,
            donutShare: pct / 100,
            color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
          };
        })
        .sort((a, b) => b.pct - a.pct)
    : [];

  if (!hasData) {
    return (
      <Card data-testid="theme-split-card" className="p-5">
        <CardHeader>
          <ThemeSplitTitle />
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-slate-700/30 bg-slate-900/30 p-6 text-center text-xs text-slate-400">
            No theme weights
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="theme-split-card" className="p-5">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-500/10 p-2 text-purple-400">
            <PieChart className="h-5 w-5" />
          </div>
          <ThemeSplitTitle />
        </div>
        <div className="text-right">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Total weight
          </div>
          <div className="text-xl font-bold text-white">{totalWeight.toFixed(1)}%</div>
        </div>
      </CardHeader>
      <CardContent className="pt-3">
        {totalWeight < 99.5 ? (
          <p className="mb-3 text-xs text-slate-400" data-testid="theme-gap">
            {totalWeight.toFixed(0)}% grouped, {(100 - totalWeight).toFixed(0)}% not itemised
          </p>
        ) : null}
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative flex-shrink-0 h-44 w-44">
            <svg className="h-full w-full" viewBox="0 0 160 160">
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
                          key={slice.theme}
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
                          <title>{`${slice.theme}: ${slice.pct.toFixed(1)}%`}</title>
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
                Total
              </span>
              <span className="text-sm font-extrabold text-white" data-testid="theme-total-pct">
                {totalWeight.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2">
            {slices.map((slice) => (
              <div
                key={slice.theme}
                className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 transition-colors"
                data-testid={`theme-row-${slice.theme.replace(/\s+/g, '-')}`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate font-medium text-slate-200">{slice.theme}</span>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <span className="font-semibold text-white">{slice.pct.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
