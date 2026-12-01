import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';
import { Loading } from '../components/Loading';

interface ProjectDetails {
  id: string;
  name: string;
  description: string | null;
  status: string;
  team: { id: string; name: string; key: string };
}

interface ProjectMetrics {
  totalIssues: number;
  openIssues: number;
  completedIssues: number;
  contributors: number;
  recentActivity: number;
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

export function ProjectPage() {
  const { id } = useParams<{ id: string }>();

  const { data: projectData, isLoading: projectLoading } = useQuery({
    queryKey: ['projects', id],
    queryFn: () => api.get<{ project: ProjectDetails }>(`/projects/${id}`),
    enabled: !!id,
  });

  const { data: metricsData } = useQuery({
    queryKey: ['metrics', 'projects', id],
    queryFn: () => api.get<{ metrics: ProjectMetrics }>(`/metrics/projects/${id}`),
    enabled: !!id,
  });

  const { data: issuesData } = useQuery({
    queryKey: ['issues', { projectId: id }],
    queryFn: () =>
      api.get<{ issues: IssueListItem[] }>('/issues', {
        params: { projectId: id, limit: 100 },
      }),
    enabled: !!id,
  });

  if (projectLoading) {
    return <Loading message="Loading project..." />;
  }

  if (!projectData) {
    return (
      <div className="container mx-auto max-w-7xl p-6">
        <div className="text-center text-text-secondary">Project not found</div>
      </div>
    );
  }

  const project = projectData.project;
  const metrics = metricsData?.metrics;
  const issues = issuesData?.issues || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-6">
        <Link to="/projects" className="text-sm text-ember-coral hover:underline">
          ← Back to projects
        </Link>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text-primary">{project.name}</h1>
            <p className="mt-2 text-text-secondary">{project.team.name}</p>
          </div>
          <Badge variant={project.status === 'active' ? 'success' : 'default'}>
            {project.status}
          </Badge>
        </div>
        {project.description && (
          <p className="mt-4 text-text-secondary">{project.description}</p>
        )}
      </div>

      {metrics && (
        <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-ember-coral">{metrics.totalIssues}</div>
              <div className="mt-1 text-sm text-text-tertiary">Total Issues</div>
              <div className="mt-2 text-xs text-text-secondary">
                {metrics.completedIssues} completed
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-mint-accent">{metrics.openIssues}</div>
              <div className="mt-1 text-sm text-text-tertiary">Open Issues</div>
              <div className="mt-2 text-xs text-text-secondary">Currently in progress</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-text-primary">{metrics.contributors}</div>
              <div className="mt-1 text-sm text-text-tertiary">Contributors</div>
              <div className="mt-2 text-xs text-text-secondary">Team members involved</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-text-primary">{metrics.recentActivity}</div>
              <div className="mt-1 text-sm text-text-tertiary">Recent Updates</div>
              <div className="mt-2 text-xs text-text-secondary">In the last 7 days</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Project Issues</CardTitle>
        </CardHeader>
        <CardContent>
          {issues.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">
              No issues in this project yet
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
