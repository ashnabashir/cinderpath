import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button, Badge, Input } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';

interface IssueListItem {
  id: string;
  title: string;
  number: number;
  priority: 0 | 1 | 2 | 3 | 4;
  team: { id: string; key: string; name: string };
  status: { id: string; name: string; type: string };
  assignee: { id: string; name: string } | null;
  creator: { name: string };
  _count: { comments: number };
}

export function IssuesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: issuesData, isLoading } = useQuery({
    queryKey: ['issues', { search }],
    queryFn: () => api.get<{ issues: IssueListItem[] }>('/issues', { params: { search, limit: 50 } }),
  });

  const issues = issuesData?.issues || [];

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary">Issues</h1>
          <p className="mt-1 text-text-secondary">Track and manage work</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>Create Issue</Button>
      </div>

      <div className="mb-4">
        <Input
          type="search"
          placeholder="Search issues..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-text-secondary">Loading issues...</div>
      ) : issues.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated py-24 text-center topographic-lines">
          <h3 className="text-lg font-medium text-text-primary">No issues found</h3>
          <p className="mt-2 text-sm text-text-secondary">
            {search ? 'Try a different search term' : 'Create your first issue to get started'}
          </p>
          {!search && (
            <Button className="mt-4" onClick={() => setShowCreateModal(true)}>
              Create Issue
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {issues.map((issue) => (
            <Link
              key={issue.id}
              to={`/issues/${issue.id}`}
              className="block rounded-lg border border-border bg-surface-elevated p-4 transition-colors hover:bg-surface-hover"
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
                  <h3 className="mt-2 text-base font-medium text-text-primary">{issue.title}</h3>
                  <div className="mt-2 flex items-center gap-4 text-sm text-text-tertiary">
                    <span>Created by {issue.creator.name}</span>
                    {issue.assignee && <span>• Assigned to {issue.assignee.name}</span>}
                    {issue._count.comments > 0 && <span>• {issue._count.comments} comments</span>}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showCreateModal && <CreateIssueModal onClose={() => setShowCreateModal(false)} />}
    </div>
  );
}

function CreateIssueModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [teamId, setTeamId] = useState('');

  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: () => api.get<{ teams: Array<{ id: string; name: string; key: string }> }>('/teams'),
  });

  const createMutation = useMutation({
    mutationFn: (data: { teamId: string; title: string; description?: string }) =>
      api.post('/issues', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      onClose();
    },
  });

  const teams = teamsData?.teams || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !title) return;
    createMutation.mutate({ teamId, title, description: description || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg border border-border bg-surface-elevated p-6">
        <h2 className="text-xl font-semibold text-text-primary">Create Issue</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary">Team</label>
            <select
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
              required
            >
              <option value="">Select a team</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name} ({team.key})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue..."
              rows={4}
              className="mt-1 block w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create'}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
