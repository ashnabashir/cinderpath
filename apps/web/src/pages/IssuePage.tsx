import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { PRIORITY_LABELS } from '@cinderpath/domain';
import { useState } from 'react';

interface IssueDetails {
  id: string;
  title: string;
  description: string | null;
  number: number;
  priority: 0 | 1 | 2 | 3 | 4;
  team: { id: string; key: string; name: string };
  status: { id: string; name: string; type: string };
  assignee: { id: string; name: string; email: string } | null;
  creator: { id: string; name: string; email: string };
  project: { id: string; name: string } | null;
  cycle: { id: string; name: string; startDate: string; endDate: string } | null;
  comments: Array<{
    id: string;
    content: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
  }>;
}

export function IssuePage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['issues', id],
    queryFn: () => api.get<{ issue: IssueDetails }>(`/issues/${id}`),
    enabled: !!id,
  });

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => api.post(`/issues/${id}/comments`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues', id] });
      setComment('');
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-5xl p-6">
        <div className="py-12 text-center text-text-secondary">Loading issue...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto max-w-5xl p-6">
        <div className="py-12 text-center text-text-secondary">Issue not found</div>
      </div>
    );
  }

  const issue = data.issue;

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    addCommentMutation.mutate(comment);
  };

  return (
    <div className="container mx-auto max-w-5xl p-6">
      <div className="mb-4">
        <Link to="/issues" className="text-sm text-ember-coral hover:underline">
          ← Back to issues
        </Link>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-text-tertiary">
          <span className="font-medium">
            {issue.team.key}-{issue.number}
          </span>
          <Badge variant="default">{issue.status.name}</Badge>
          {issue.priority >= 3 && <Badge variant="danger">{PRIORITY_LABELS[issue.priority]}</Badge>}
        </div>
        <h1 className="mt-2 text-3xl font-bold text-text-primary">{issue.title}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-lg border border-border bg-surface-elevated p-6">
            <h2 className="text-lg font-semibold text-text-primary">Description</h2>
            {issue.description ? (
              <div className="mt-3 text-text-secondary whitespace-pre-wrap">{issue.description}</div>
            ) : (
              <div className="mt-3 text-text-tertiary italic">No description provided</div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-surface-elevated p-6">
            <h2 className="text-lg font-semibold text-text-primary">
              Comments ({issue.comments.length})
            </h2>
            <div className="mt-4 space-y-4">
              {issue.comments.map((comment) => (
                <div key={comment.id} className="rounded-lg bg-surface-base p-4">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-text-primary">{comment.user.name}</span>
                    <span className="text-sm text-text-tertiary">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-2 text-text-secondary whitespace-pre-wrap">{comment.content}</div>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddComment} className="mt-4">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                className="w-full rounded-md border border-border bg-surface-base px-3 py-2 text-text-primary"
              />
              <Button type="submit" className="mt-2" disabled={addCommentMutation.isPending}>
                {addCommentMutation.isPending ? 'Adding...' : 'Add Comment'}
              </Button>
            </form>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-elevated p-4">
            <h3 className="font-semibold text-text-primary">Details</h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-text-tertiary">Status</dt>
                <dd className="mt-1 text-text-primary">{issue.status.name}</dd>
              </div>
              <div>
                <dt className="text-text-tertiary">Priority</dt>
                <dd className="mt-1 text-text-primary">{PRIORITY_LABELS[issue.priority]}</dd>
              </div>
              <div>
                <dt className="text-text-tertiary">Assignee</dt>
                <dd className="mt-1 text-text-primary">
                  {issue.assignee ? issue.assignee.name : 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-text-tertiary">Creator</dt>
                <dd className="mt-1 text-text-primary">{issue.creator.name}</dd>
              </div>
              {issue.project && (
                <div>
                  <dt className="text-text-tertiary">Project</dt>
                  <dd className="mt-1 text-text-primary">{issue.project.name}</dd>
                </div>
              )}
              {issue.cycle && (
                <div>
                  <dt className="text-text-tertiary">Cycle</dt>
                  <dd className="mt-1 text-text-primary">{issue.cycle.name}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
