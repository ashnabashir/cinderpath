import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  team: {
    id: string;
    name: string;
    key: string;
  };
  _count: {
    issues: number;
  };
}

export function ProjectsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get<{ projects: Project[] }>('/projects'),
  });

  const projects = data?.projects || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">Projects</h1>
        <p className="mt-1 text-text-secondary">Track project progress</p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-text-secondary">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated py-24 text-center topographic-lines">
          <h3 className="text-lg font-medium text-text-primary">No projects yet</h3>
          <p className="mt-2 text-sm text-text-secondary">Create a project to organize your work</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">{project.name}</CardTitle>
                  <Badge variant={project.status === 'active' ? 'success' : 'default'}>
                    {project.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {project.description && (
                  <p className="text-sm text-text-secondary line-clamp-2">{project.description}</p>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <span className="text-sm text-text-tertiary">{project.team.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-ember-coral">{project._count.issues}</div>
                    <div className="text-xs text-text-tertiary">issues</div>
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
