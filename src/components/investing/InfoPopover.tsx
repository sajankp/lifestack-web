import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, useInRouterContext } from 'react-router';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export const SafeRouterLink: React.FC<{
  to: string;
  className?: string;
  testId?: string;
  children: React.ReactNode;
}> = ({ to, className, testId, children }) => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return (
      <Link to={to} className={className} data-testid={testId}>
        {children}
      </Link>
    );
  }
  return (
    <a href={to} className={className} data-testid={testId}>
      {children}
    </a>
  );
};

interface InfoPopoverProps {
  title: string;
  description: React.ReactNode;
  settingsTo?: string;
  settingsLabel?: string;
  ariaLabel?: string;
  testId?: string;
  settingsLinkTestId?: string;
}

/**
 * Accessible (i) explanation popover that opens on both hover and click/focus,
 * optionally linking to a relevant Settings route.
 */
export const InfoPopover: React.FC<InfoPopoverProps> = ({
  title,
  description,
  settingsTo,
  settingsLabel = 'Manage in Settings',
  ariaLabel,
  testId,
  settingsLinkTestId,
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={testId}
          aria-label={ariaLabel ?? `About ${title}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-600/80 text-[10px] font-semibold leading-none text-slate-300 hover:border-cyan-400 hover:bg-slate-700/60 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 transition-colors"
        >
          <span aria-hidden="true">i</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="w-80 p-3.5 text-xs leading-relaxed"
      >
        <div className="font-semibold text-white">{title}</div>
        <div className="mt-1.5 text-slate-300 space-y-1.5">{description}</div>
        {settingsTo ? (
          <div className="mt-2.5 border-t border-slate-800 pt-2">
            <SafeRouterLink
              to={settingsTo}
              testId={settingsLinkTestId}
              className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200"
            >
              {settingsLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </SafeRouterLink>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
