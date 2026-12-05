import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { summariesService } from '../../services/summaries';
import { DropdownSelect } from '../DropdownSelect';
import { Button } from '../ui/button';

const cadenceDayOptions = [
  { value: '0', label: 'Monday' },
  { value: '1', label: 'Tuesday' },
  { value: '2', label: 'Wednesday' },
  { value: '3', label: 'Thursday' },
  { value: '4', label: 'Friday' },
  { value: '5', label: 'Saturday' },
  { value: '6', label: 'Sunday' },
] as const;

const cadenceHourOptions = Array.from({ length: 24 }, (_, hour) => ({
  value: String(hour),
  label: `${String(hour).padStart(2, '0')}:00 UTC`,
}));

const localTimeForUtcHour = (hourUtc: string): string | null => {
  const hour = Number(hourUtc);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  const when = new Date();
  when.setUTCHours(hour, 0, 0, 0);
  const localTime = when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `${String(hour).padStart(2, '0')}:00 UTC is ${localTime} your local time${
    tz ? ` (${tz})` : ''
  }.`;
};

export const SummariesSettingsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [cadenceDayOfWeek, setCadenceDayOfWeek] = useState('0');
  const [cadenceHourUtc, setCadenceHourUtc] = useState('1');

  const { data: summaryCadenceSettings } = useQuery({
    queryKey: ['summaries', 'weekly', 'settings'],
    queryFn: () => summariesService.getCadenceSettings(),
  });

  React.useEffect(() => {
    setCadenceDayOfWeek(String(summaryCadenceSettings?.cadence_day_of_week ?? 0));
    setCadenceHourUtc(String(summaryCadenceSettings?.cadence_hour_utc ?? 1));
  }, [summaryCadenceSettings?.cadence_day_of_week, summaryCadenceSettings?.cadence_hour_utc]);

  const updateCadenceSettingsMutation = useMutation({
    mutationFn: () =>
      summariesService.updateCadenceSettings({
        cadence_day_of_week: Number(cadenceDayOfWeek),
        cadence_hour_utc: Number(cadenceHourUtc),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['summaries', 'weekly', 'settings'] });
    },
  });

  return (
    <section
      data-testid="master-summary-cadence-settings"
      className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
    >
      <h2 className="text-lg font-semibold text-white">Weekly Summary Cadence</h2>
      <p className="mt-1 text-sm text-slate-400">
        Choose which day and hour (UTC) your weekly summary is generated. Monthly cadence isn&apos;t
        available yet.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr,1fr,auto] max-w-lg">
        <DropdownSelect
          testId="master-summary-cadence-day"
          value={cadenceDayOfWeek}
          onChange={setCadenceDayOfWeek}
          options={cadenceDayOptions}
          placeholder="Day of week"
        />
        <DropdownSelect
          testId="master-summary-cadence-hour"
          value={cadenceHourUtc}
          onChange={setCadenceHourUtc}
          options={cadenceHourOptions}
          placeholder="Hour (UTC)"
        />
        <Button
          data-testid="master-summary-cadence-save"
          type="button"
          onClick={() => updateCadenceSettingsMutation.mutate()}
          disabled={updateCadenceSettingsMutation.isPending || !summaryCadenceSettings}
        >
          {updateCadenceSettingsMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
      </div>
      {localTimeForUtcHour(cadenceHourUtc) && (
        <p className="mt-3 text-xs text-slate-500" data-testid="master-summary-cadence-local-hint">
          {localTimeForUtcHour(cadenceHourUtc)}
        </p>
      )}
    </section>
  );
};
