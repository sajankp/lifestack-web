import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { authService } from '../../services/auth';
import { useAuthStore } from '../../store/authStore';
import { browserTimezone } from '../../utils/timezone';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { ToggleSwitch } from '../ui/toggle-switch';

export const PreferencesSettingsTab: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);
  const { activeWorkspace } = useActiveWorkspace(true);
  const workspaceId = activeWorkspace?.public_id;
  const detectedTimezone = browserTimezone() || 'UTC';
  const [userTimezone, setUserTimezone] = useState(user?.timezone ?? detectedTimezone);
  const [showLauncher, setShowLauncher] = useState(true);

  useEffect(() => {
    if (workspaceId) {
      setShowLauncher(
        window.localStorage.getItem(`lifestack:show-capture-launcher:${workspaceId}`) !== 'false',
      );
    }
  }, [workspaceId]);

  const handleToggleLauncher = (checked: boolean) => {
    setShowLauncher(checked);
    if (workspaceId) {
      window.localStorage.setItem(
        `lifestack:show-capture-launcher:${workspaceId}`,
        String(checked),
      );
      window.dispatchEvent(new Event('lifestack:show-capture-launcher-change'));
    }
  };

  const updateTimezoneMutation = useMutation({
    mutationFn: () => authService.updateTimezone(userTimezone.trim()),
    onSuccess: (updatedUser) => setSession(updatedUser),
  });

  return (
    <section
      data-testid="master-timezone-settings"
      className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
    >
      <h2 className="text-lg font-semibold text-white">Timezone</h2>
      <p className="mt-1 text-sm text-slate-400">
        Sets your calendar-day boundaries across Lifestack. Account activity uses this to identify
        each day&apos;s closing balance.
      </p>
      <div className="mt-4 grid grid-cols-1 max-w-xl gap-3 sm:grid-cols-[1fr,auto]">
        <div>
          <Label htmlFor="user-timezone">IANA timezone</Label>
          <Input
            id="user-timezone"
            data-testid="master-user-timezone"
            className="mt-1.5"
            value={userTimezone}
            onChange={(event) => setUserTimezone(event.target.value)}
            placeholder="Asia/Kolkata"
          />
        </div>
        <Button
          data-testid="master-user-timezone-save"
          type="button"
          className="self-end"
          onClick={() => updateTimezoneMutation.mutate()}
          disabled={updateTimezoneMutation.isPending || !userTimezone.trim()}
        >
          {updateTimezoneMutation.isPending ? 'Saving...' : 'Save timezone'}
        </Button>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Browser detected: {detectedTimezone}. Use an IANA name so daylight-saving changes are
        handled automatically.
      </p>
      {updateTimezoneMutation.isSuccess ? (
        <p className="mt-2 text-sm text-emerald-400">Timezone saved.</p>
      ) : null}
      {updateTimezoneMutation.isError ? (
        <p className="mt-2 text-sm text-rose-400">
          Could not save that timezone. Enter a valid IANA timezone such as Asia/Kolkata.
        </p>
      ) : null}
      <div className="mt-5 border-t border-slate-800 pt-4">
        <h3 className="text-sm font-semibold text-white">Capture launcher</h3>
        <p className="mt-1 text-sm text-slate-400">
          Control the visibility of the floating quick-capture launcher.
        </p>
        <div className="mt-3 max-w-sm">
          <ToggleSwitch
            testId="settings-capture-launcher-toggle"
            checked={showLauncher}
            onChange={handleToggleLauncher}
            label="Show floating capture launcher"
          />
        </div>
      </div>
    </section>
  );
};
