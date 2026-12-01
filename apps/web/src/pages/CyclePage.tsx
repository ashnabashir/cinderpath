import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';
import { Loading } from '../components/Loading';
import { formatDate } from '../lib/utils';

interface CycleDetails {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  team: { id: string; name: string; key: string };
}

interface CycleMetrics {
  totalIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  todoIssues: number;
  completionPercentage: number;
  daysRemaining: number;
  estimateTotal: number;
  estimateCompleted: number;
  velocity: number | null;
}

interface IssueListItem {
  id: string;
  title: string;
  number: number;
  priority: 0 | 1 | 2 | 3 | 4;
  team: { key: string };
  status: { name: string; type: string };
  assignee: { name: string } | null;
}

export function CyclePage() {
  const { id } = useParams<{ id: string }>();

  const { data: cycleData, isLoading: cycleLoading } = useQuery({
    queryKey: ['cycles', id],
    queryFn: () => api.get<{ cycle: CycleDetails }>(`/cycles/${id}`),
    enabled: !!id,
  });

  const { data: metricsData } = useQuery({
    queryKey: ['metrics', 'cycles', id],
    queryFn: () => api.get<{ metrics: CycleMetrics }>(`/metrics/cycles/${id}`),
    enabled: !!id,
  });

  const { data: issuesData } = useQuery({
    queryKey: ['issues', { cycleId: id }],
    queryFn: () =>
      api.get<{ issues: IssueListItem[] }>('/issues', {
        params: { cycleId: id, limit: 100 },
      }),
    enabled: !!id,
  });

  if (cycleLoading) {
    return <Loading message="Loading cycle..." />;
  }

  if (!cycleData) {
    return (
      <div className="container mx-auto max-w-7xl p-6">
        <div className="text-center text-text-secondary">Cycle not found</div>
      </div>
    );
  }

  const cycle = cycleData.cycle;
  const metrics = metricsData?.metrics;
  const issues = issuesData?.issues || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-6">
        <Link to="/issues" className="text-sm text-ember-coral hover:underline">
          ← Back to issues
        </Link>
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">{cycle.name}</h1>
        <p className="mt-2 text-text-secondary">
          {cycle.team.name} • {formatDate(cycle.startDate)} - {formatDate(cycle.endDate)}
        </p>
      </div>

      {metrics && (
        <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-ember-coral">{metrics.completionPercentage}%</div>
              <div className="mt-1 text-sm text-text-tertiary">Completion</div>
              <div className="mt-2 text-xs text-text-secondary">
                {metrics.completedIssues} of {metrics.totalIssues} issues
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-mint-accent">{metrics.inProgressIssues}</div>
              <div className="mt-1 text-sm text-text-tertiary">In Progress</div>
              <div className="mt-2 text-xs text-text-secondary">{metrics.todoIssues} in backlog</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-text-primary">{metrics.daysRemaining}</div>
              <div className="mt-1 text-sm text-text-tertiary">Days Remaining</div>
              {metrics.velocity && (
                <div className="mt-2 text-xs text-text-secondary">
                  Velocity: {metrics.velocity.toFixed(1)} issues/day
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-text-primary">{metrics.estimateCompleted}</div>
              <div className="mt-1 text-sm text-text-tertiary">Points Completed</div>
              <div className="mt-2 text-xs text-text-secondary">
                of {metrics.estimateTotal} total
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Issues in Cycle</CardTitle>
        </CardHeader>
        <CardContent>
          {issues.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">
              No issues in this cycle yet
            </div>
          ) : (
            <div className="space-y-2">
              {issues.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="block rounded-lg border border-border bg-surface-base p-4 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-text-tertiary">
                          {issue.team.key}-{issue.number}
                        </span>
                        <Badge variant="default">{issue.status.name}</Badge>
                        {issue.priority >= 3 && (
                          <Badge variant="danger">{PRIORITY_LABELS[issue.priority]}</Badge>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-medium text-text-primary">
                        {issue.title}
                      </h3>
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
    </div>
  );
}
