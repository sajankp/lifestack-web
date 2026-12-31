import React from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import type { SortDir } from './format';

export const SortableHeader = ({
  children,
  col,
  activeCol,
  dir,
  onSort,
  className,
  supportedCols,
}: {
  children: React.ReactNode;
  col: string;
  activeCol: string;
  dir: SortDir;
  onSort: (col: string, dir: SortDir) => void;
  className?: string;
  supportedCols?: string[];
}) => {
  const isSupported = supportedCols == null || supportedCols.includes(col);
  const isActive = activeCol === col;
  const nextDir: SortDir = isActive && dir === 'asc' ? 'desc' : 'asc';
  return (
    <th
      data-testid={`sort-header-${col}`}
      className={`px-4 py-3 ${
        isSupported ? 'cursor-pointer hover:text-slate-200' : 'text-slate-400'
      } select-none transition-colors ${className ?? ''}`}
      aria-sort={isSupported && isActive ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
      onClick={() => {
        if (isSupported) onSort(col, nextDir);
      }}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {isSupported ? (
          isActive ? (
            dir === 'asc' ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )
          ) : (
            <ChevronsUpDown className="h-3 w-3 opacity-30" />
          )
        ) : null}
      </span>
    </th>
  );
};

export const SummaryCard = ({
  label,
  value,
  icon,
  testId,
  valueTitle,
  className = '',
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  testId?: string;
  valueTitle?: string;
  className?: string;
}) => (
  <div
    className={`min-w-0 rounded-2xl border border-slate-700/50 bg-slate-800/60 p-4 sm:p-5 ${className}`}
  >
    <div className="mb-2 inline-flex rounded-xl bg-slate-700/60 p-2 text-slate-100">{icon}</div>
    <p className="text-sm text-slate-400">{label}</p>
    <p
      data-testid={testId}
      title={valueTitle}
      className="mt-2 break-words text-xl font-bold text-white sm:text-2xl"
    >
      {value}
    </p>
  </div>
);
