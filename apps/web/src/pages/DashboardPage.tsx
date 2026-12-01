import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';

interface IssueWithDetails {
  id: string;
  title: string;
  number: number;
  priority: 0 | 1 | 2 | 3 | 4;
  team: { key: string; name: string };
  status: { name: string; type: string };
  assignee: { name: string } | null;
  createdAt: string;
}

export function DashboardPage() {
  const { data: issuesData } = useQuery({
    queryKey: ['issues', 'recent'],
    queryFn: () => api.get<{ issues: IssueWithDetails[] }>('/issues', { params: { limit: 10 } }),
  });

  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: () => api.get<{ teams: Array<{ id: string; name: string; key: string; _count: { issues: number } }> }>('/teams'),
  });

  const issues = issuesData?.issues || [];
  const teams = teamsData?.teams || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">Dashboard</h1>
        <p className="mt-1 text-text-secondary">Your workspace overview</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Issues</CardTitle>
          </CardHeader>
          <CardContent>
            {issues.length === 0 ? (
              <div className="py-12 text-center topographic-lines">
                <p className="text-text-secondary">No issues yet</p>
                <Link to="/issues" className="mt-2 inline-block text-sm text-ember-coral hover:underline">
                  Create your first issue
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {issues.map((issue) => (
                  <Link
                    key={issue.id}
                    to={`/issues/${issue.id}`}
                    className="block rounded-lg border border-border bg-surface-base p-3 transition-colors hover:bg-surface-hover"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-text-tertiary">
                            {issue.team.key}-{issue.number}
                          </span>
                          <Badge variant="default">{issue.status.name}</Badge>
                          {issue.priority >= 3 && (
                            <Badge variant="danger">{PRIORITY_LABELS[issue.priority]}</Badge>
                          )}
                        </div>
                        <h3 className="mt-1 font-medium text-text-primary">{issue.title}</h3>
                        <p className="mt-1 text-sm text-text-tertiary">
                          {issue.assignee ? `Assigned to ${issue.assignee.name}` : 'Unassigned'}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teams</CardTitle>
          </CardHeader>
          <CardContent>
            {teams.length === 0 ? (
              <div className="py-12 text-center topographic-lines">
                <p className="text-text-secondary">No teams yet</p>
                <Link to="/teams" className="mt-2 inline-block text-sm text-ember-coral hover:underline">
                  Create your first team
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {teams.map((team) => (
                  <Link
                    key={team.id}
                    to="/teams"
                    className="block rounded-lg border border-border bg-surface-base p-4 transition-colors hover:bg-surface-hover"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-text-primary">{team.name}</h3>
                        <p className="mt-1 text-sm text-text-tertiary">{team.key}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-ember-coral">{team._count.issues}</div>
                        <div className="text-xs text-text-tertiary">issues</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
