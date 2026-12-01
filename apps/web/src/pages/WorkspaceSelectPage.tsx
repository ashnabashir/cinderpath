import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, Button } from '@cinderpath/ui';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import type { Workspace } from '@cinderpath/domain';

export function WorkspaceSelectPage() {
  const { selectWorkspace } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.get<{ workspaces: Workspace[] }>('/workspaces'),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <div className="text-text-secondary">Loading workspaces...</div>
      </div>
    );
  }

  const workspaces = data?.workspaces || [];

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 topographic-lines">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <CardTitle>Select a workspace</CardTitle>
        </CardHeader>
        <CardContent>
          {workspaces.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">
              <p>You are not a member of any workspaces yet.</p>
              <p className="mt-2 text-sm">Create a workspace to get started.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {workspaces.map((workspace) => (
                <button
                  key={workspace.id}
                  onClick={() => selectWorkspace(workspace.id)}
                  className="flex items-center gap-4 rounded-lg border border-border bg-surface-elevated p-4 text-left transition-colors hover:bg-surface-hover"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-ember-coral text-white font-semibold text-lg">
                    {workspace.name[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-primary">{workspace.name}</h3>
                    <p className="text-sm text-text-tertiary">{workspace.slug}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
