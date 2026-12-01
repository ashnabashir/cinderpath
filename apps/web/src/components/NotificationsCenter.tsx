import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from '../lib/formatting';

interface Notification {
  id: string;
  type: 'mention' | 'assignment' | 'comment' | 'status_change' | 'due_date' | 'sla_breach';
  title: string;
  body: string;
  issueIdentifier?: string;
  issueId?: string;
  actorName?: string;
  actorAvatar?: string;
  createdAt: Date;
  read: boolean;
  url?: string;
  metadata?: Record<string, any>;
}

interface NotificationGroup {
  key: string;
  title: string;
  notifications: Notification[];
  issue?: {
    identifier: string;
    title: string;
  };
  project?: {
    name: string;
  };
}

interface NotificationsCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  onMarkAsRead: (ids: string[]) => void;
  onMarkAllAsRead: () => void;
  onNotificationClick: (notification: Notification) => void;
  onDelete: (id: string) => void;
}

export function NotificationsCenter({
  isOpen,
  onClose,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onNotificationClick,
  onDelete,
}: NotificationsCenterProps) {
  const [filterType, setFilterType] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<'issue' | 'project' | 'none'>('issue');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNotifications, setSelectedNotifications] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    if (isOpen && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const filteredNotifications = useMemo(() => {
    let filtered = notifications;

    if (showUnreadOnly) {
      filtered = filtered.filter(n => !n.read);
    }

    if (filterType) {
      filtered = filtered.filter(n => n.type === filterType);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        n =>
          n.title.toLowerCase().includes(query) ||
          n.body.toLowerCase().includes(query) ||
          n.issueIdentifier?.toLowerCase().includes(query) ||
          n.actorName?.toLowerCase().includes(query)
      );
    }

    return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [notifications, showUnreadOnly, filterType, searchQuery]);

  const groupedNotifications = useMemo((): NotificationGroup[] => {
    if (groupBy === 'none') {
      return [{
        key: 'all',
        title: 'All Notifications',
        notifications: filteredNotifications,
      }];
    }

    const groups = new Map<string, NotificationGroup>();

    filteredNotifications.forEach(notification => {
      let key: string;
      let title: string;
      let issue: NotificationGroup['issue'];
      let project: NotificationGroup['project'];

      if (groupBy === 'issue' && notification.issueIdentifier) {
        key = notification.issueId || notification.issueIdentifier;
        title = notification.issueIdentifier;
        issue = {
          identifier: notification.issueIdentifier,
          title: notification.metadata?.issueTitle || 'Issue',
        };
      } else if (groupBy === 'project' && notification.metadata?.projectName) {
        key = notification.metadata.projectId || notification.metadata.projectName;
        title = notification.metadata.projectName;
        project = {
          name: notification.metadata.projectName,
        };
      } else {
        key = 'other';
        title = 'Other';
      }

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          title,
          notifications: [],
          issue,
          project,
        });
      }

      groups.get(key)!.notifications.push(notification);
    });

    return Array.from(groups.values()).sort((a, b) => {
      const aLatest = Math.max(...a.notifications.map(n => n.createdAt.getTime()));
      const bLatest = Math.max(...b.notifications.map(n => n.createdAt.getTime()));
      return bLatest - aLatest;
    });
  }, [filteredNotifications, groupBy]);

  const paginatedGroups = useMemo(() => {
    return groupedNotifications.slice(0, page * pageSize);
  }, [groupedNotifications, page]);

  const stats = useMemo(() => {
    const total = notifications.length;
    const unread = notifications.filter(n => !n.read).length;
    const byType = notifications.reduce((acc, n) => {
      acc[n.type] = (acc[n.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return { total, unread, byType };
  }, [notifications]);

  const handleNotificationClick = useCallback(
    (notification: Notification) => {
      if (!notification.read) {
        onMarkAsRead([notification.id]);
      }
      onNotificationClick(notification);
    },
    [onMarkAsRead, onNotificationClick]
  );

  const handleSelectAll = useCallback(() => {
    if (selectedNotifications.size === filteredNotifications.length) {
      setSelectedNotifications(new Set());
    } else {
      setSelectedNotifications(new Set(filteredNotifications.map(n => n.id)));
    }
  }, [selectedNotifications, filteredNotifications]);

  const handleMarkSelectedAsRead = useCallback(() => {
    if (selectedNotifications.size > 0) {
      onMarkAsRead(Array.from(selectedNotifications));
      setSelectedNotifications(new Set());
    }
  }, [selectedNotifications, onMarkAsRead]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedNotifications.size > 0) {
      selectedNotifications.forEach(id => onDelete(id));
      setSelectedNotifications(new Set());
    }
  }, [selectedNotifications, onDelete]);

  const getNotificationIcon = (type: Notification['type']): string => {
    switch (type) {
      case 'mention': return '💬';
      case 'assignment': return '👤';
      case 'comment': return '💭';
      case 'status_change': return '🔄';
      case 'due_date': return '📅';
      case 'sla_breach': return '⚠️';
      default: return '🔔';
    }
  };

  const getNotificationColor = (type: Notification['type']): string => {
    switch (type) {
      case 'mention': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'assignment': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'comment': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'status_change': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'due_date': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'sla_breach': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-ink-500/20 text-ink-400 border-ink-500/30';
    }
  };

  const sendBrowserNotification = useCallback((notification: Notification) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.body,
        icon: '/favicon.ico',
        tag: notification.id,
      });
    }
  }, []);

  useEffect(() => {
    const unreadNotifications = notifications.filter(n => !n.read);
    unreadNotifications.slice(0, 3).forEach(sendBrowserNotification);
  }, [notifications, sendBrowserNotification]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-surface border-l border-ink-600 shadow-2xl flex flex-col max-h-screen">
        <div className="p-6 border-b border-ink-600">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-ink-50">Notifications</h2>
              <p className="text-sm text-ink-400 mt-1">
                {stats.unread > 0 ? (
                  <>
                    <span className="text-primary font-semibold">{stats.unread}</span> unread
                    {' · '}
                  </>
                ) : null}
                {stats.total} total
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-ink-400 hover:text-ink-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 bg-surface-light border border-ink-600 rounded-lg text-ink-100 placeholder-ink-500 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-ink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setFilterType(null)}
              className={`px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${
                filterType === null
                  ? 'bg-primary text-white'
                  : 'bg-surface-light text-ink-300 hover:bg-surface-lighter'
              }`}
            >
              All ({stats.total})
            </button>
            {Object.entries(stats.byType).map(([type, count]) => (
              <button
                key={type}
                onClick={() => setFilterType(filterType === type ? null : type)}
                className={`px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${
                  filterType === type
                    ? 'bg-primary text-white'
                    : 'bg-surface-light text-ink-300 hover:bg-surface-lighter'
                }`}
              >
                {getNotificationIcon(type as any)} {type.replace('_', ' ')} ({count})
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-3 bg-surface-light border-b border-ink-600">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-ink-300">
              <input
                type="checkbox"
                checked={selectedNotifications.size === filteredNotifications.length && filteredNotifications.length > 0}
                onChange={handleSelectAll}
                className="rounded"
              />
              Select All
            </label>

            {selectedNotifications.size > 0 && (
              <>
                <button
                  onClick={handleMarkSelectedAsRead}
                  className="text-sm text-primary hover:text-primary-400 transition-colors"
                >
                  Mark as Read ({selectedNotifications.size})
                </button>
                <button
                  onClick={handleDeleteSelected}
                  className="text-sm text-red-400 hover:text-red-300 transition-colors"
                >
                  Delete ({selectedNotifications.size})
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-300">
              <input
                type="checkbox"
                checked={showUnreadOnly}
                onChange={e => setShowUnreadOnly(e.target.checked)}
                className="rounded"
              />
              Unread Only
            </label>

            <select
              value={groupBy}
              onChange={e => setGroupBy(e.target.value as any)}
              className="px-2 py-1 bg-surface text-ink-100 rounded border border-ink-600 text-sm"
            >
              <option value="none">No Grouping</option>
              <option value="issue">Group by Issue</option>
              <option value="project">Group by Project</option>
            </select>

            {stats.unread > 0 && (
              <button
                onClick={onMarkAllAsRead}
                className="text-sm text-primary hover:text-primary-400 transition-colors whitespace-nowrap"
              >
                Mark All Read
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {paginatedGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12">
              <div className="text-6xl mb-4">🔔</div>
              <div className="text-xl text-ink-300 font-semibold">No notifications</div>
              <p className="text-ink-500 text-sm mt-2">
                {searchQuery ? 'Try a different search' : "You're all caught up!"}
              </p>
            </div>
          ) : (
            <div className="space-y-4 p-6">
              {paginatedGroups.map(group => (
                <div key={group.key}>
                  {groupBy !== 'none' && (
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="text-sm font-semibold text-ink-300 uppercase tracking-wide">
                        {group.issue ? (
                          <>
                            {group.issue.identifier} · {group.issue.title}
                          </>
                        ) : group.project ? (
                          group.project.name
                        ) : (
                          group.title
                        )}
                      </h3>
                      <div className="flex-1 h-px bg-ink-700" />
                      <span className="text-xs text-ink-500">
                        {group.notifications.length} notification{group.notifications.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  )}

                  <div className="space-y-2">
                    {group.notifications.map(notification => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border transition-all ${
                          notification.read
                            ? 'bg-surface-light border-ink-700 hover:border-ink-600'
                            : 'bg-surface border-ink-600 hover:border-ink-500'
                        } ${selectedNotifications.has(notification.id) ? 'ring-2 ring-primary' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={selectedNotifications.has(notification.id)}
                            onChange={e => {
                              const newSelected = new Set(selectedNotifications);
                              if (e.target.checked) {
                                newSelected.add(notification.id);
                              } else {
                                newSelected.delete(notification.id);
                              }
                              setSelectedNotifications(newSelected);
                            }}
                            className="mt-1 rounded"
                            onClick={e => e.stopPropagation()}
                          />

                          <div
                            className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-xl border ${getNotificationColor(notification.type)}`}
                          >
                            {getNotificationIcon(notification.type)}
                          </div>

                          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleNotificationClick(notification)}>
                            <div className="flex items-center gap-2 mb-1">
                              {!notification.read && (
                                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                              )}
                              <h4 className="font-semibold text-ink-100 text-sm">
                                {notification.title}
                              </h4>
                              {notification.issueIdentifier && (
                                <span className="px-2 py-0.5 bg-surface-lighter rounded text-xs text-ink-400">
                                  {notification.issueIdentifier}
                                </span>
                              )}
                            </div>

                            <p className="text-sm text-ink-300 mb-2">
                              {notification.body}
                            </p>

                            <div className="flex items-center gap-3 text-xs text-ink-500">
                              {notification.actorName && (
                                <span className="flex items-center gap-1">
                                  <span>by</span>
                                  <span className="text-ink-400 font-medium">{notification.actorName}</span>
                                </span>
                              )}
                              <span>{formatDistanceToNow(notification.createdAt)} ago</span>
                            </div>
                          </div>

                          <button
                            onClick={e => {
                              e.stopPropagation();
                              onDelete(notification.id);
                            }}
                            className="flex-shrink-0 text-ink-500 hover:text-red-400 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {groupedNotifications.length > paginatedGroups.length && (
                <button
                  onClick={() => setPage(p => p + 1)}
                  className="w-full py-3 text-center text-sm text-primary hover:text-primary-400 transition-colors"
                >
                  Load More ({groupedNotifications.length - paginatedGroups.length} remaining)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
