import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Building2 } from 'lucide-react';
import { formatCountryCode } from '../../utils/countryFormat';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { SafeRouterLink } from './InfoPopover';

interface CompanySymbolPopoverProps {
  companyId: string;
  companyName: string;
  companyTicker: string | null;
  sector?: string | null;
  countryCode?: string | null;
  directValue?: string | null;
  lookthroughValue?: string | null;
  portfolioSharePct?: number | null;
  label?: React.ReactNode;
  testId?: string;
}

/**
 * Interactive company symbol trigger with hover + click popover displaying
 * sector/country classification, direct vs look-through values, and a direct
 * link to manage the security/constituents in Settings.
 */
export const CompanySymbolPopover: React.FC<CompanySymbolPopoverProps> = ({
  companyId,
  companyName,
  companyTicker,
  sector,
  countryCode,
  directValue,
  lookthroughValue,
  portfolioSharePct,
  label,
  testId,
}) => {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => () => clearCloseTimer(), []);

  const handleMouseEnter = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), 150);
  };

  const displaySymbol = companyTicker ?? companyName;
  const searchQuery = encodeURIComponent(companyTicker || companyName);
  const settingsUrl = `/settings/instruments?q=${searchQuery}`;
  const countryLabel = countryCode ? formatCountryCode(countryCode) : 'Unknown';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={testId ?? `exposure-company-trigger-${companyId}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-left font-medium text-slate-100 underline decoration-slate-600 decoration-dotted underline-offset-4 hover:text-cyan-300 hover:decoration-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded transition-colors"
        >
          {label ?? displaySymbol}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="w-80 p-3.5 text-xs"
        data-testid={`exposure-company-popover-${companyId}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <div className="mt-0.5 rounded-md bg-cyan-500/10 p-1.5 text-cyan-300 flex-shrink-0">
              <Building2 className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">{companyName}</div>
              {companyTicker ? (
                <div className="text-[11px] font-mono text-slate-400">{companyTicker}</div>
              ) : null}
            </div>
          </div>
          {portfolioSharePct != null ? (
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 flex-shrink-0">
              {portfolioSharePct.toFixed(1)}%
            </span>
          ) : null}
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-slate-500">Sector</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{sector || 'Unclassified'}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-slate-500">Country</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{countryLabel}</dd>
          </div>
          {directValue ? (
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-slate-500">Direct</dt>
              <dd className="mt-0.5 font-medium text-slate-200">{directValue}</dd>
            </div>
          ) : null}
          {lookthroughValue ? (
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-slate-500">Look-through</dt>
              <dd className="mt-0.5 font-medium text-white">{lookthroughValue}</dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
          Sector & country classify the underlying company across holdings (distinct from custom
          holding Themes).
        </p>

        <div className="mt-2.5 border-t border-slate-800 pt-2 flex items-center justify-between gap-2">
          <SafeRouterLink
            to={settingsUrl}
            testId={`exposure-company-settings-link-${companyId}`}
            className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200"
          >
            Edit company in Settings
            <ArrowUpRight className="h-3.5 w-3.5" />
          </SafeRouterLink>
        </div>
      </PopoverContent>
    </Popover>
  );
};
