import { db } from './db.js';
import { broadcastToWorkspace } from './websocket.js';
import type { ActivityEventType } from '@cinderpath/domain';

interface CreateActivityEventParams {
  workspaceId: string;
  actorId: string;
  issueId: string | null;
  eventType: ActivityEventType;
  metadata: Record<string, unknown>;
}

export async function createActivityEvent(params: CreateActivityEventParams): Promise<void> {
  const event = await db.activityEvent.create({
    data: params,
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      },
      issue: {
        select: {
          id: true,
          title: true,
          number: true,
          team: {
            select: {
              key: true,
            },
          },
        },
      },
    },
  });

  broadcastToWorkspace(params.workspaceId, 'activity:created', event);
}

export async function getIssueActivity(
  issueId: string,
  workspaceId: string,
  limit = 50
): Promise<unknown[]> {
  const events = await db.activityEvent.findMany({
    where: {
      issueId,
      workspaceId,
    },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });

  return events;
}

export async function getWorkspaceActivity(
  workspaceId: string,
  limit = 100,
  offset = 0
): Promise<unknown[]> {
  const events = await db.activityEvent.findMany({
    where: {
      workspaceId,
    },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      },
      issue: {
        select: {
          id: true,
          title: true,
          number: true,
          team: {
            select: {
              key: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    skip: offset,
    take: limit,
  });

  return events;
}

export async function getTeamActivity(
  teamId: string,
  workspaceId: string,
  limit = 100
): Promise<unknown[]> {
  const events = await db.activityEvent.findMany({
    where: {
      workspaceId,
      issue: {
        teamId,
      },
    },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      },
      issue: {
        select: {
          id: true,
          title: true,
          number: true,
          team: {
            select: {
              key: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });

  return events;
}

export function formatActivityMessage(
  eventType: ActivityEventType,
  metadata: Record<string, unknown>,
  actorName: string
): string {
  switch (eventType) {
    case 'issue_created':
      return `${actorName} created this issue`;
    case 'issue_updated':
      return `${actorName} updated this issue`;
    case 'issue_deleted':
      return `${actorName} deleted this issue`;
    case 'issue_status_changed':
      return `${actorName} changed status`;
    case 'issue_assigned':
      return `${actorName} assigned this issue`;
    case 'issue_unassigned':
      return `${actorName} unassigned this issue`;
    case 'comment_created':
      return `${actorName} commented`;
    case 'comment_updated':
      return `${actorName} updated a comment`;
    case 'comment_deleted':
      return `${actorName} deleted a comment`;
    default:
      return `${actorName} performed an action`;
  }
}
