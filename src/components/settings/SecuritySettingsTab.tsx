import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, LockKeyhole, Unplug } from 'lucide-react';
import { useDisplayProfile } from '../../hooks/useDisplayProfile';
import { queryKeys } from '../../lib/queryKeys';
import { authService } from '../../services/auth';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

export const SecuritySettingsTab: React.FC = () => {
  const { locale: displayLocale } = useDisplayProfile();
  const queryClient = useQueryClient();
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('');

  const { data: authIdentities } = useQuery({
    queryKey: ['auth', 'identities'],
    queryFn: () => authService.getAuthIdentities(),
  });
  const { data: mcpConnections } = useQuery({
    queryKey: queryKeys.auth.mcpConnections(),
    queryFn: authService.listMcpConnections,
  });

  const setPasswordMutation = useMutation({
    mutationFn: () => authService.setPassword(newPassword),
    onSuccess: () => {
      setNewPassword('');
      setNewPasswordConfirmation('');
      void queryClient.invalidateQueries({ queryKey: ['auth', 'identities'] });
    },
  });
  const unlinkOAuthMutation = useMutation({
    mutationFn: (provider: 'google' | 'github') => authService.unlinkOAuth(provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'identities'] });
    },
  });
  const revokeMcpMutation = useMutation({
    mutationFn: authService.revokeMcpConnection,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.mcpConnections() });
    },
  });
  const revokeAllMcpMutation = useMutation({
    mutationFn: authService.revokeAllMcpConnections,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.mcpConnections() });
    },
  });

  return (
    <>
      <section
        data-testid="settings-security-section"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <div className="flex items-start gap-3">
          <LockKeyhole className="mt-1 h-5 w-5 text-cyan-300" />
          <div>
            <h2 className="text-lg font-semibold text-white">Sign-in methods</h2>
            <p className="mt-1 text-sm text-slate-400">
              Link another sign-in method to this account. Linking requires you to be signed in and
              never merges accounts based on email alone.
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(['google', 'github'] as const).map((provider) => {
            const linked = Boolean(authIdentities?.providers?.includes(provider));
            const canUnlink = Boolean(
              authIdentities?.has_password || (authIdentities?.providers?.length ?? 0) > 1,
            );
            return (
              <Button
                key={provider}
                type="button"
                variant="secondary"
                data-testid={`settings-link-${provider}`}
                onClick={() => {
                  if (linked) {
                    if (window.confirm(`Unlink ${provider} from this account?`)) {
                      unlinkOAuthMutation.mutate(provider);
                    }
                  } else {
                    authService.linkOAuth(provider);
                  }
                }}
                disabled={unlinkOAuthMutation.isPending || (linked && !canUnlink)}
              >
                <Link2 className="mr-2 h-4 w-4" />
                {linked
                  ? canUnlink
                    ? `Unlink ${provider === 'google' ? 'Google' : 'GitHub'}`
                    : `${provider === 'google' ? 'Google' : 'GitHub'} linked (only method)`
                  : `Link ${provider === 'google' ? 'Google' : 'GitHub'}`}
              </Button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Password sign-in</h2>
        <p className="mt-1 text-sm text-slate-400">
          {authIdentities?.has_password
            ? 'A password is already configured for this account. Use the password change flow to update it.'
            : 'Add a password so this account can also sign in without an OAuth provider.'}
        </p>
        {!authIdentities?.has_password && (
          <div className="mt-4 grid grid-cols-1 max-w-xl gap-3 sm:grid-cols-2">
            <Input
              type="password"
              aria-label="New password"
              placeholder="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <Input
              type="password"
              aria-label="Confirm new password"
              placeholder="Confirm new password"
              value={newPasswordConfirmation}
              onChange={(event) => setNewPasswordConfirmation(event.target.value)}
            />
            <p className="text-xs text-slate-500 sm:col-span-2">
              Password must be 8–128 characters and include uppercase, lowercase, a number, and a
              special character.
            </p>
            <Button
              type="button"
              data-testid="settings-set-password"
              onClick={() => setPasswordMutation.mutate()}
              disabled={
                setPasswordMutation.isPending ||
                !newPassword ||
                newPassword !== newPasswordConfirmation
              }
            >
              {setPasswordMutation.isPending ? 'Saving...' : 'Add password'}
            </Button>
          </div>
        )}
        {setPasswordMutation.isError && (
          <p className="mt-3 text-sm text-rose-300">Could not configure the password.</p>
        )}
        {unlinkOAuthMutation.isError && (
          <p className="mt-3 text-sm text-rose-300">
            Could not unlink that provider. Keep at least one sign-in method connected.
          </p>
        )}
      </section>

      <section
        data-testid="settings-mcp-connections"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <div className="flex items-start gap-3">
          <Unplug className="mt-1 h-5 w-5 text-cyan-300" />
          <div>
            <h2 className="text-lg font-semibold text-white">
              Connected MCP apps ({mcpConnections?.total ?? 0})
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Review and revoke applications that can access Lifestack through MCP.
            </p>
          </div>
          {(mcpConnections?.total ?? 0) > 0 ? (
            <Button
              type="button"
              variant="secondary"
              className="ml-auto shrink-0 text-rose-300 hover:text-rose-200"
              disabled={revokeAllMcpMutation.isPending}
              onClick={() => {
                if (window.confirm('Revoke access for all connected MCP apps?')) {
                  revokeAllMcpMutation.mutate();
                }
              }}
              data-testid="settings-mcp-revoke-all"
            >
              Revoke all
            </Button>
          ) : null}
        </div>
        {mcpConnections?.items.length ? (
          <div className="mt-5 space-y-3">
            {mcpConnections.items.map((connection) => (
              <div
                key={connection.public_id}
                className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-100">
                    {connection.client_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {connection.scopes.join(', ') || 'No scopes'}
                    {connection.last_used_at
                      ? ` · Last used ${new Date(connection.last_used_at).toLocaleString(
                          displayLocale,
                        )}`
                      : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 text-rose-300 hover:text-rose-200"
                  disabled={revokeMcpMutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Revoke MCP access for ${connection.client_name}?`)) {
                      revokeMcpMutation.mutate(connection.public_id);
                    }
                  }}
                  data-testid={`settings-mcp-revoke-${connection.public_id}`}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl border border-dashed border-slate-700 px-4 py-5 text-sm text-slate-500">
            No MCP apps are connected to this account.
          </p>
        )}
        {revokeMcpMutation.isError ? (
          <p className="mt-3 text-sm text-rose-300">Could not revoke that MCP connection.</p>
        ) : null}
        {revokeAllMcpMutation.isError ? (
          <p className="mt-3 text-sm text-rose-300">Could not revoke MCP connections.</p>
        ) : null}
      </section>
    </>
  );
};
