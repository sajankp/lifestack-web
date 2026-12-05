import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { reportException } from '../../lib/analytics';
import { platformService } from '../../services/platform';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

export const DangerSettingsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const { activeWorkspace: currentWorkspace } = useActiveWorkspace(true);
  const activeWorkspaceId = currentWorkspace?.public_id;

  const [isResetting, setIsResetting] = useState(false);
  const [resetStatus, setResetStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [isConfirmResetOpen, setIsConfirmResetOpen] = useState(false);
  const [resetConfirmationText, setResetConfirmationText] = useState('');

  React.useEffect(() => {
    setResetStatus('idle');
    setIsConfirmResetOpen(false);
    setResetConfirmationText('');
  }, [activeWorkspaceId]);

  const { data: demoResetStatus, isLoading: isDemoResetStatusLoading } = useQuery({
    queryKey: ['platform', 'demo-reset-status', activeWorkspaceId],
    queryFn: () => {
      if (!activeWorkspaceId) {
        throw new Error('Active workspace is required before loading demo reset status');
      }
      return platformService.getDemoResetStatus(activeWorkspaceId);
    },
    enabled: Boolean(activeWorkspaceId),
  });

  const performResetDemoData = async () => {
    if (!currentWorkspace || !demoResetStatus?.allowed) return;
    setIsResetting(true);
    setResetStatus('idle');
    try {
      await platformService.resetDemoData(currentWorkspace.public_id);
      setResetStatus('success');
      setResetConfirmationText('');
      void queryClient.invalidateQueries();
    } catch (err) {
      reportException(err, 'demo_reset');
      setResetStatus('error');
    } finally {
      setIsResetting(false);
    }
  };

  if (!currentWorkspace) {
    return null;
  }

  return (
    <>
      <details
        data-testid="master-demo-reset-section"
        open
        className="group rounded-2xl border border-rose-900/50 bg-rose-950/10 p-6"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-lg font-semibold text-rose-200">
            <AlertTriangle className="h-5 w-5" />
            Demo Data & Reset
          </span>
          <ChevronDown className="h-4 w-4 text-rose-300 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-3 text-sm text-rose-200/80">
          Reset <strong>{currentWorkspace.name}</strong> to seed a clean, deterministic mock dataset
          (including demo transactions, budgets, instruments, holdings, and notifications).{' '}
          <strong>Warning:</strong> This will delete all current accounts, transactions, and
          holdings in this workspace.
        </p>
        <div className="mt-4">
          <Button
            data-testid="master-demo-reset-button"
            type="button"
            className="bg-rose-600 hover:bg-rose-500 hover:shadow-rose-500/40 shadow-rose-500/20 text-white"
            onClick={() => {
              setResetConfirmationText('');
              setIsConfirmResetOpen(true);
            }}
            disabled={isResetting || !demoResetStatus?.allowed}
          >
            {isResetting ? 'Resetting Workspace...' : 'Reset & Seed Demo Data'}
          </Button>
          {isDemoResetStatusLoading ? (
            <p className="mt-2 text-xs text-slate-500">Loading reset status...</p>
          ) : null}
          {demoResetStatus && !demoResetStatus.allowed ? (
            <p className="mt-2 text-xs text-rose-400">
              {demoResetStatus.reason ?? 'You do not have permission to reset this workspace.'}
            </p>
          ) : null}
          {resetStatus === 'success' && (
            <div className="mt-3 rounded-lg border border-emerald-600/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              Workspace successfully reset and seeded with demo data!
            </div>
          )}
          {resetStatus === 'error' && (
            <div className="mt-3 rounded-lg border border-rose-600/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              Failed to reset workspace. Please try again.
            </div>
          )}
        </div>
      </details>

      <Dialog open={isConfirmResetOpen} onOpenChange={setIsConfirmResetOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset {currentWorkspace.name}?</DialogTitle>
            <DialogDescription>
              This action will permanently delete all accounts, transactions, budgets, holdings,
              cash balances, and tasks in {currentWorkspace.name}. It will seed deterministic demo
              data in their place. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="demo-reset-confirmation">Type the workspace name to confirm</Label>
            <Input
              id="demo-reset-confirmation"
              data-testid="master-demo-reset-confirmation"
              value={resetConfirmationText}
              onChange={(event) => setResetConfirmationText(event.target.value)}
              placeholder={currentWorkspace.name}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setIsConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-rose-600 hover:bg-rose-500 hover:shadow-rose-500/40 shadow-rose-500/20 text-white"
              onClick={() => {
                setIsConfirmResetOpen(false);
                void performResetDemoData();
              }}
              disabled={
                isResetting ||
                !demoResetStatus?.allowed ||
                resetConfirmationText !== currentWorkspace.name
              }
            >
              {isResetting ? 'Resetting...' : 'Reset & Seed'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
