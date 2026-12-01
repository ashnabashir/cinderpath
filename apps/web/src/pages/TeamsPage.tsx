import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@cinderpath/ui';
import { api } from '../lib/api';

interface Team {
  id: string;
  name: string;
  key: string;
  _count: {
    memberships: number;
    issues: number;
  };
}

export function TeamsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => api.get<{ teams: Team[] }>('/teams'),
  });

  const teams = data?.teams || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">Teams</h1>
        <p className="mt-1 text-text-secondary">Organize work by team</p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-text-secondary">Loading teams...</div>
      ) : teams.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated py-24 text-center topographic-lines">
          <h3 className="text-lg font-medium text-text-primary">No teams yet</h3>
          <p className="mt-2 text-sm text-text-secondary">Create a team to get started</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <Card key={team.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">{team.name}</CardTitle>
                  <span className="rounded-md bg-ember-coral/10 px-2 py-1 text-sm font-medium text-ember-coral">
                    {team.key}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-text-primary">{team._count.issues}</div>
                    <div className="text-sm text-text-tertiary">Issues</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-text-primary">{team._count.memberships}</div>
                    <div className="text-sm text-text-tertiary">Members</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
