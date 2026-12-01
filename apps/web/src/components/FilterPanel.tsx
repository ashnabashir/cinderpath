import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Label } from '@cinderpath/ui';
import { api } from '../lib/api';

export interface IssueFilters {
  teamId?: string;
  statusId?: string;
  assigneeId?: string;
  projectId?: string;
  cycleId?: string;
  priority?: number;
  labelIds?: string[];
  createdBy?: string;
}

interface FilterPanelProps {
  filters: IssueFilters;
  onChange: (filters: IssueFilters) => void;
  onClose: () => void;
}

export function FilterPanel({ filters, onChange, onClose }: FilterPanelProps) {
  const [localFilters, setLocalFilters] = useState<IssueFilters>(filters);

  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: () => api.get<{ teams: Array<{ id: string; name: string; key: string }> }>('/teams'),
  });

  const { data: statusesData } = useQuery({
    queryKey: ['workflow-statuses', localFilters.teamId],
    queryFn: () =>
      api.get<{ statuses: Array<{ id: string; name: string }> }>('/workflow-statuses', {
        params: { teamId: localFilters.teamId },
      }),
    enabled: !!localFilters.teamId,
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects', localFilters.teamId],
    queryFn: () =>
      api.get<{ projects: Array<{ id: string; name: string }> }>('/projects', {
        params: { teamId: localFilters.teamId },
      }),
    enabled: !!localFilters.teamId,
  });

  const { data: cyclesData } = useQuery({
    queryKey: ['cycles', localFilters.teamId],
    queryFn: () =>
      api.get<{ cycles: Array<{ id: string; name: string }> }>('/cycles', {
        params: { teamId: localFilters.teamId },
      }),
    enabled: !!localFilters.teamId,
  });

  const { data: membersData } = useQuery({
    queryKey: ['workspaces', 'current', 'members'],
    queryFn: async () => {
      const workspaces = await api.get<{ workspaces: Array<{ id: string }> }>('/workspaces');
      if (workspaces.workspaces.length > 0) {
        return api.get<{
          members: Array<{ user: { id: string; name: string; email: string } }>;
        }>(`/workspaces/${workspaces.workspaces[0].id}/members`);
      }
      return { members: [] };
    },
  });

  const { data: labelsData } = useQuery({
    queryKey: ['labels'],
    queryFn: () => api.get<{ labels: Array<{ id: string; name: string; color: string }> }>('/labels'),
  });

  const handleApply = () => {
    onChange(localFilters);
    onClose();
  };

  const handleReset = () => {
    setLocalFilters({});
    onChange({});
    onClose();
  };

  const teams = teamsData?.teams || [];
  const statuses = statusesData?.statuses || [];
  const projects = projectsData?.projects || [];
  const cycles = cyclesData?.cycles || [];
  const members = membersData?.members || [];
  const labels = labelsData?.labels || [];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-text-primary">Filter Issues</h2>
        <button onClick={onClose} className="text-text-tertiary hover:text-text-primary">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <Label className="mb-2 block">Team</Label>
          <select
            value={localFilters.teamId || ''}
            onChange={(e) =>
              setLocalFilters({
                ...localFilters,
                teamId: e.target.value || undefined,
                statusId: undefined,
                projectId: undefined,
                cycleId: undefined,
              })
            }
            className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
          >
            <option value="">All teams</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name} ({team.key})
              </option>
            ))}
          </select>
        </div>

        {localFilters.teamId && (
          <>
            <div>
              <Label className="mb-2 block">Status</Label>
              <select
                value={localFilters.statusId || ''}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    statusId: e.target.value || undefined,
                  })
                }
                className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
              >
                <option value="">All statuses</option>
                {statuses.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="mb-2 block">Project</Label>
              <select
                value={localFilters.projectId || ''}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    projectId: e.target.value || undefined,
                  })
                }
                className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
              >
                <option value="">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="mb-2 block">Cycle</Label>
              <select
                value={localFilters.cycleId || ''}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    cycleId: e.target.value || undefined,
                  })
                }
                className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
              >
                <option value="">All cycles</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div>
          <Label className="mb-2 block">Assignee</Label>
          <select
            value={localFilters.assigneeId || ''}
            onChange={(e) =>
              setLocalFilters({
                ...localFilters,
                assigneeId: e.target.value || undefined,
              })
            }
            className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
          >
            <option value="">All assignees</option>
            {members.map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label className="mb-2 block">Priority</Label>
          <select
            value={localFilters.priority?.toString() || ''}
            onChange={(e) =>
              setLocalFilters({
                ...localFilters,
                priority: e.target.value ? parseInt(e.target.value) : undefined,
              })
            }
            className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
          >
            <option value="">All priorities</option>
            <option value="4">Urgent</option>
            <option value="3">High</option>
            <option value="2">Medium</option>
            <option value="1">Low</option>
            <option value="0">No Priority</option>
          </select>
        </div>

        <div>
          <Label className="mb-2 block">Labels</Label>
          <div className="space-y-2">
            {labels.map((label) => (
              <label key={label.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={localFilters.labelIds?.includes(label.id) || false}
                  onChange={(e) => {
                    const current = localFilters.labelIds || [];
                    const updated = e.target.checked
                      ? [...current, label.id]
                      : current.filter((id) => id !== label.id);
                    setLocalFilters({
                      ...localFilters,
                      labelIds: updated.length > 0 ? updated : undefined,
                    });
                  }}
                  className="rounded border-border"
                />
                <span
                  className="inline-block h-3 w-3 rounded"
                  style={{ backgroundColor: label.color }}
                />
                <span className="text-sm text-text-primary">{label.name}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-t border-border p-4">
        <Button onClick={handleApply} className="flex-1">
          Apply Filters
        </Button>
        <Button onClick={handleReset} variant="secondary">
          Reset
        </Button>
      </div>
    </div>
  );
}
