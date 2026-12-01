import { db } from './db.js';
import { broadcastToWorkspace } from './websocket.js';
import type { NotificationEventType } from '@cinderpath/domain';

interface CreateNotificationParams {
  userId: string;
  issueId: string | null;
  eventType: NotificationEventType;
  metadata: Record<string, unknown>;
}

export async function createNotification(params: CreateNotificationParams): Promise<void> {
  const notification = await db.notification.create({
    data: params,
    include: {
      issue: {
        select: {
          id: true,
          title: true,
          number: true,
          team: {
            select: {
              key: true,
              workspaceId: true,
            },
          },
        },
      },
    },
  });

  if (notification.issue?.team.workspaceId) {
    broadcastToWorkspace(notification.issue.team.workspaceId, 'notification:created', {
      ...notification,
      userId: params.userId,
    });
  }
}

export async function createMentionNotifications(
  content: string,
  issueId: string,
  actorId: string,
  commentId?: string
): Promise<void> {
  const mentionedUserIds = extractMentionedUserIds(content);

  for (const userId of mentionedUserIds) {
    if (userId !== actorId) {
      await createNotification({
        userId,
        issueId,
        eventType: 'comment_mentioned',
        metadata: {
          actorId,
          commentId,
        },
      });
    }
  }
}

export async function notifyIssueAssignment(
  issueId: string,
  assigneeId: string,
  assignedBy: string
): Promise<void> {
  if (assigneeId !== assignedBy) {
    await createNotification({
      userId: assigneeId,
      issueId,
      eventType: 'issue_assigned',
      metadata: {
        assignedBy,
      },
    });
  }
}

export async function notifyIssueWatchers(
  issueId: string,
  eventType: NotificationEventType,
  metadata: Record<string, unknown>,
  excludeUserId?: string
): Promise<void> {
  const issue = await db.issue.findUnique({
    where: { id: issueId },
    include: {
      assignee: true,
      creator: true,
      comments: {
        select: {
          userId: true,
        },
        distinct: ['userId'],
      },
    },
  });

  if (!issue) return;

  const watcherIds = new Set<string>();
  
  if (issue.assigneeId) watcherIds.add(issue.assigneeId);
  watcherIds.add(issue.creatorId);
  
  for (const comment of issue.comments) {
    watcherIds.add(comment.userId);
  }

  if (excludeUserId) {
    watcherIds.delete(excludeUserId);
  }

  for (const userId of watcherIds) {
    await createNotification({
      userId,
      issueId,
      eventType,
      metadata,
    });
  }
}

function extractMentionedUserIds(content: string): string[] {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const userIds: string[] = [];
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    userIds.push(match[2]);
  }

  return userIds;
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: string
): Promise<boolean> {
  const result = await db.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return result.count > 0;
}

export async function markAllNotificationsAsRead(userId: string): Promise<number> {
  const result = await db.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return result.count;
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return db.notification.count({
    where: {
      userId,
      readAt: null,
    },
  });
}

export async function deleteOldNotifications(daysOld = 90): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const result = await db.notification.deleteMany({
    where: {
      createdAt: {
        lt: cutoffDate,
      },
      readAt: {
        not: null,
      },
    },
  });

  return result.count;
}
