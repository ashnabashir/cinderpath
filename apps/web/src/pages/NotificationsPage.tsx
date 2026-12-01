import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button, Badge } from '@cinderpath/ui';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/utils';
import { Loading } from '../components/Loading';

interface Notification {
  id: string;
  eventType: string;
  metadata: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
  issue: {
    id: string;
    title: string;
    number: number;
    team: {
      key: string;
    };
  } | null;
}

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<{ notifications: Notification[] }>('/notifications'),
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  if (isLoading) {
    return <Loading message="Loading notifications..." />;
  }

  const notifications = data?.notifications || [];
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="container mx-auto max-w-5xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary">Notifications</h1>
          <p className="mt-1 text-text-secondary">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={() => markAllAsReadMutation.mutate()} variant="secondary">
            Mark all as read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated py-24 text-center topographic-lines">
          <h3 className="text-lg font-medium text-text-primary">No notifications</h3>
          <p className="mt-2 text-sm text-text-secondary">
            You'll receive notifications when you're mentioned or assigned to issues
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkAsRead={() => markAsReadMutation.mutate(notification.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationItem({
  notification,
  onMarkAsRead,
}: {
  notification: Notification;
  onMarkAsRead: () => void;
}) {
  const getMessage = (notification: Notification): string => {
    switch (notification.eventType) {
      case 'issue_assigned':
        return 'You were assigned to';
      case 'issue_mentioned':
        return 'You were mentioned in';
      case 'comment_mentioned':
        return 'You were mentioned in a comment on';
      case 'comment_replied':
        return 'Someone replied to your comment on';
      default:
        return 'Activity on';
    }
  };

  const isUnread = !notification.readAt;

  return (
    <div
      className={`flex items-start gap-4 rounded-lg border p-4 transition-colors ${
        isUnread
          ? 'border-ember-coral/50 bg-ember-coral/5'
          : 'border-border bg-surface-elevated'
      }`}
    >
      {isUnread && (
        <div className="mt-1 h-2 w-2 rounded-full bg-ember-coral flex-shrink-0" />
      )}
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-text-secondary">{getMessage(notification)}</span>
          {notification.issue && (
            <Link
              to={`/issues/${notification.issue.id}`}
              className="font-medium text-ember-coral hover:underline"
            >
              {notification.issue.team.key}-{notification.issue.number}
            </Link>
          )}
        </div>
        {notification.issue && (
          <p className="mt-1 text-sm text-text-primary">{notification.issue.title}</p>
        )}
        <p className="mt-2 text-xs text-text-tertiary">
          {formatRelativeTime(notification.createdAt)}
        </p>
      </div>
      {isUnread && (
        <button
          onClick={onMarkAsRead}
          className="text-sm text-ember-coral hover:underline"
        >
          Mark as read
        </button>
      )}
    </div>
  );
}
