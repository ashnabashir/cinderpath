import { db } from './db.js';
import type { Prisma } from '@prisma/client';

export interface SearchIssuesParams {
  workspaceId: string;
  query: string;
  teamId?: string;
  statusId?: string;
  assigneeId?: string;
  projectId?: string;
  cycleId?: string;
  priority?: number;
  labelIds?: string[];
  createdBy?: string;
  limit?: number;
  offset?: number;
}

export async function searchIssues(params: SearchIssuesParams) {
  const {
    workspaceId,
    query,
    teamId,
    statusId,
    assigneeId,
    projectId,
    cycleId,
    priority,
    labelIds,
    createdBy,
    limit = 50,
    offset = 0,
  } = params;

  const where: Prisma.IssueWhereInput = {
    team: {
      workspaceId,
    },
  };

  if (query) {
    where.OR = [
      {
        title: {
          contains: query,
          mode: 'insensitive',
        },
      },
      {
        description: {
          contains: query,
          mode: 'insensitive',
        },
      },
    ];
  }

  if (teamId) where.teamId = teamId;
  if (statusId) where.statusId = statusId;
  if (assigneeId) where.assigneeId = assigneeId;
  if (projectId) where.projectId = projectId;
  if (cycleId) where.cycleId = cycleId;
  if (priority !== undefined) where.priority = priority;
  if (createdBy) where.creatorId = createdBy;

  if (labelIds && labelIds.length > 0) {
    where.labels = {
      some: {
        labelId: {
          in: labelIds,
        },
      },
    };
  }

  const [issues, total] = await Promise.all([
    db.issue.findMany({
      where,
      include: {
        status: true,
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
            key: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        cycle: {
          select: {
            id: true,
            name: true,
          },
        },
        labels: {
          include: {
            label: true,
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: [
        { priority: 'desc' },
        { updatedAt: 'desc' },
      ],
      skip: offset,
      take: limit,
    }),
    db.issue.count({ where }),
  ]);

  return {
    issues,
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };
}

export async function searchUsers(
  workspaceId: string,
  query: string,
  limit = 10
): Promise<unknown[]> {
  const users = await db.user.findMany({
    where: {
      workspaceMemberships: {
        some: {
          workspaceId,
        },
      },
      OR: [
        {
          name: {
            contains: query,
            mode: 'insensitive',
          },
        },
        {
          email: {
            contains: query,
            mode: 'insensitive',
          },
        },
      ],
    },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
    },
    take: limit,
  });

  return users;
}

export async function searchTeams(
  workspaceId: string,
  query: string,
  limit = 10
): Promise<unknown[]> {
  const teams = await db.team.findMany({
    where: {
      workspaceId,
      OR: [
        {
          name: {
            contains: query,
            mode: 'insensitive',
          },
        },
        {
          key: {
            contains: query,
            mode: 'insensitive',
          },
        },
      ],
    },
    select: {
      id: true,
      name: true,
      key: true,
    },
    take: limit,
  });

  return teams;
}

export async function searchProjects(
  workspaceId: string,
  query: string,
  teamId?: string,
  limit = 10
): Promise<unknown[]> {
  const projects = await db.project.findMany({
    where: {
      team: {
        workspaceId,
        ...(teamId && { id: teamId }),
      },
      name: {
        contains: query,
        mode: 'insensitive',
      },
    },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      team: {
        select: {
          id: true,
          name: true,
          key: true,
        },
      },
    },
    take: limit,
  });

  return projects;
}

export interface GlobalSearchResult {
  issues: unknown[];
  users: unknown[];
  teams: unknown[];
  projects: unknown[];
}

export async function globalSearch(
  workspaceId: string,
  query: string,
  limit = 5
): Promise<GlobalSearchResult> {
  const [issues, users, teams, projects] = await Promise.all([
    searchIssues({ workspaceId, query, limit }),
    searchUsers(workspaceId, query, limit),
    searchTeams(workspaceId, query, limit),
    searchProjects(workspaceId, query, undefined, limit),
  ]);

  return {
    issues: issues.issues,
    users,
    teams,
    projects,
  };
}
