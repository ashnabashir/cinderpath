import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';

interface WorkflowStatus {
  id: string;
  name: string;
  type: string;
  position: number;
}

interface IssueCard {
  id: string;
  title: string;
  number: number;
  priority: 0 | 1 | 2 | 3 | 4;
  team: { key: string };
  statusId: string;
  assignee: { name: string } | null;
}

export function BoardPage() {
  const queryClient = useQueryClient();
  const [selectedTeam, setSelectedTeam] = useState<string>('');

  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: () => api.get<{ teams: Array<{ id: string; name: string; key: string }> }>('/teams'),
  });

  const teams = teamsData?.teams || [];

  const teamId = selectedTeam || teams[0]?.id;

  const { data: statusesData } = useQuery({
    queryKey: ['workflow-statuses', teamId],
    queryFn: () => api.get<{ statuses: WorkflowStatus[] }>('/workflow-statuses', { params: { teamId } }),
    enabled: !!teamId,
  });

  const { data: issuesData } = useQuery({
    queryKey: ['issues', { teamId }],
    queryFn: () => api.get<{ issues: IssueCard[] }>('/issues', { params: { teamId, limit: 100 } }),
    enabled: !!teamId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ issueId, statusId }: { issueId: string; statusId: string }) =>
      api.patch(`/issues/${issueId}`, { statusId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const statuses = statusesData?.statuses || [];
  const issues = issuesData?.issues || [];

  const issuesByStatus = statuses.reduce((acc, status) => {
    acc[status.id] = issues.filter((issue) => issue.statusId === status.id);
    return acc;
  }, {} as Record<string, IssueCard[]>);

  const handleDragStart = (e: React.DragEvent, issueId: string) => {
    e.dataTransfer.setData('issueId', issueId);
  };

  const handleDrop = (e: React.DragEvent, statusId: string) => {
    e.preventDefault();
    const issueId = e.dataTransfer.getData('issueId');
    updateStatusMutation.mutate({ issueId, statusId });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  if (!teamId) {
    return (
      <div className="container mx-auto max-w-7xl p-6">
        <div className="rounded-lg border border-border bg-surface-elevated py-24 text-center topographic-lines">
          <h3 className="text-lg font-medium text-text-primary">No teams found</h3>
          <p className="mt-2 text-sm text-text-secondary">Create a team to view the board</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-full p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary">Board</h1>
          <p className="mt-1 text-text-secondary">Drag and drop to update status</p>
        </div>
        <div>
          <select
            value={teamId}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name} ({team.key})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {statuses.map((status) => (
          <div
            key={status.id}
            className="flex-shrink-0 w-80 rounded-lg border border-border bg-surface-elevated p-4"
            onDrop={(e) => handleDrop(e, status.id)}
            onDragOver={handleDragOver}
          >
            <h2 className="mb-4 font-semibold text-text-primary">
              {status.name}{' '}
              <span className="text-sm font-normal text-text-tertiary">
                ({issuesByStatus[status.id]?.length || 0})
              </span>
            </h2>
            <div className="space-y-2">
              {issuesByStatus[status.id]?.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, issue.id)}
                  className="block cursor-move rounded-lg border border-border bg-surface-base p-3 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm text-text-tertiary">
                      {issue.team.key}-{issue.number}
                    </span>
                    {issue.priority >= 3 && (
                      <Badge variant="danger" className="text-xs">
                        {PRIORITY_LABELS[issue.priority]}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-medium text-text-primary">{issue.title}</h3>
                  {issue.assignee && (
                    <p className="mt-2 text-xs text-text-tertiary">{issue.assignee.name}</p>
                  )}
                </Link>
              ))}
              {(!issuesByStatus[status.id] || issuesByStatus[status.id].length === 0) && (
                <div className="rounded-lg border-2 border-dashed border-border p-6 text-center text-sm text-text-tertiary">
                  Drop issues here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
