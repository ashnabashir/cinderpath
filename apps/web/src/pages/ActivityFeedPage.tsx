import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/utils';
import { Loading } from '../components/Loading';

interface ActivityEvent {
  id: string;
  eventType: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
  };
  issue: {
    id: string;
    title: string;
    number: number;
    team: {
      key: string;
      name: string;
    };
  } | null;
}

export function ActivityFeedPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['activity'],
    queryFn: () => api.get<{ events: ActivityEvent[] }>('/activity', { params: { limit: 100 } }),
  });

  if (isLoading) {
    return <Loading message="Loading activity..." />;
  }

  const events = data?.events || [];

  return (
    <div className="container mx-auto max-w-5xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">Activity Feed</h1>
        <p className="mt-1 text-text-secondary">Recent activity across your workspace</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events</CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">No activity yet</div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <ActivityEventItem key={event.id} event={event} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ActivityEventItem({ event }: { event: ActivityEvent }) {
  const getEventMessage = (event: ActivityEvent): string => {
    switch (event.eventType) {
      case 'issue_created':
        return 'created';
      case 'issue_updated':
        return 'updated';
      case 'issue_deleted':
        return 'deleted';
      case 'issue_status_changed':
        return 'changed status';
      case 'issue_assigned':
        return 'assigned';
      case 'issue_unassigned':
        return 'unassigned';
      case 'comment_created':
        return 'commented on';
      case 'comment_updated':
        return 'updated a comment on';
      case 'comment_deleted':
        return 'deleted a comment on';
      default:
        return 'performed an action on';
    }
  };

  const getEventBadge = (eventType: string) => {
    if (eventType === 'issue_created') return <Badge variant="success">Created</Badge>;
    if (eventType === 'issue_deleted') return <Badge variant="danger">Deleted</Badge>;
    if (eventType.includes('comment')) return <Badge variant="info">Comment</Badge>;
    if (eventType.includes('status')) return <Badge variant="default">Status</Badge>;
    return null;
  };

  return (
    <div className="flex items-start gap-4 rounded-lg border border-border bg-surface-base p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ember-coral text-white font-semibold">
        {event.actor.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-text-primary">{event.actor.name}</span>
          <span className="text-text-secondary">{getEventMessage(event)}</span>
          {event.issue && (
            <Link
              to={`/issues/${event.issue.id}`}
              className="font-medium text-ember-coral hover:underline"
            >
              {event.issue.team.key}-{event.issue.number}
            </Link>
          )}
          {getEventBadge(event.eventType)}
        </div>
        {event.issue && (
          <p className="mt-1 text-sm text-text-secondary">{event.issue.title}</p>
        )}
        {event.eventType === 'issue_status_changed' && event.metadata.from && event.metadata.to && (
          <p className="mt-1 text-xs text-text-tertiary">
            Status changed from {String(event.metadata.from)} to {String(event.metadata.to)}
          </p>
        )}
        <p className="mt-2 text-xs text-text-tertiary">{formatRelativeTime(event.createdAt)}</p>
      </div>
    </div>
  );
}
