import { db } from './db';

export interface ExportOptions {
  workspaceId: string;
  format: 'json' | 'csv';
  entityType: 'issues' | 'projects' | 'teams' | 'cycles' | 'comments';
  filters?: {
    teamId?: string;
    projectId?: string;
    cycleId?: string;
    statusId?: string;
    assigneeId?: string;
    priority?: number;
    startDate?: Date;
    endDate?: Date;
  };
  includeRelations?: boolean;
}

export async function exportIssues(options: ExportOptions): Promise<string> {
  const where: any = {
    project: {
      team: {
        workspaceId: options.workspaceId,
      },
    },
  };

  if (options.filters) {
    if (options.filters.projectId) {
      where.projectId = options.filters.projectId;
    }
    if (options.filters.cycleId) {
      where.cycleId = options.filters.cycleId;
    }
    if (options.filters.statusId) {
      where.statusId = options.filters.statusId;
    }
    if (options.filters.assigneeId) {
      where.assigneeId = options.filters.assigneeId;
    }
    if (options.filters.priority !== undefined) {
      where.priority = options.filters.priority;
    }
    if (options.filters.startDate || options.filters.endDate) {
      where.createdAt = {};
      if (options.filters.startDate) {
        where.createdAt.gte = options.filters.startDate;
      }
      if (options.filters.endDate) {
        where.createdAt.lte = options.filters.endDate;
      }
    }
  }

  const issues = await db.issue.findMany({
    where,
    include: options.includeRelations ? {
      status: true,
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true, key: true } },
      cycle: { select: { id: true, name: true, startDate: true, endDate: true } },
      labels: {
        include: {
          label: true,
        },
      },
      comments: {
        include: {
          author: { select: { id: true, name: true, email: true } },
        },
      },
    } : undefined,
    orderBy: { createdAt: 'desc' },
  });

  if (options.format === 'json') {
    return JSON.stringify(issues, null, 2);
  }

  const csvLines = [
    'ID,Identifier,Title,Description,Status,Priority,Assignee,Creator,Project,Cycle,Estimate,Created,Updated',
    ...issues.map(issue => {
      const fields = [
        issue.id,
        issue.identifier,
        `"${(issue.title || '').replace(/"/g, '""')}"`,
        `"${(issue.description || '').replace(/"/g, '""')}"`,
        options.includeRelations && 'status' in issue ? (issue as any).status?.name : issue.statusId,
        issue.priority,
        options.includeRelations && 'assignee' in issue ? (issue as any).assignee?.name || '' : issue.assigneeId || '',
        options.includeRelations && 'creator' in issue ? (issue as any).creator?.name || '' : issue.creatorId,
        options.includeRelations && 'project' in issue ? (issue as any).project?.name : issue.projectId,
        options.includeRelations && 'cycle' in issue ? (issue as any).cycle?.name || '' : issue.cycleId || '',
        issue.estimate || '',
        issue.createdAt.toISOString(),
        issue.updatedAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function exportProjects(workspaceId: string, format: 'json' | 'csv'): Promise<string> {
  const projects = await db.project.findMany({
    where: {
      team: {
        workspaceId,
      },
    },
    include: {
      team: { select: { id: true, name: true } },
      lead: { select: { id: true, name: true, email: true } },
      _count: {
        select: {
          issues: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (format === 'json') {
    return JSON.stringify(projects, null, 2);
  }

  const csvLines = [
    'ID,Key,Name,Description,Team,Lead,Issue Count,Start Date,Target Date,Created,Updated',
    ...projects.map(project => {
      const fields = [
        project.id,
        project.key,
        `"${project.name.replace(/"/g, '""')}"`,
        `"${(project.description || '').replace(/"/g, '""')}"`,
        project.team.name,
        project.lead?.name || '',
        project._count.issues,
        project.startDate?.toISOString() || '',
        project.targetDate?.toISOString() || '',
        project.createdAt.toISOString(),
        project.updatedAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function exportTeams(workspaceId: string, format: 'json' | 'csv'): Promise<string> {
  const teams = await db.team.findMany({
    where: { workspaceId },
    include: {
      _count: {
        select: {
          memberships: true,
          projects: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (format === 'json') {
    return JSON.stringify(teams, null, 2);
  }

  const csvLines = [
    'ID,Key,Name,Description,Member Count,Project Count,Created,Updated',
    ...teams.map(team => {
      const fields = [
        team.id,
        team.key,
        `"${team.name.replace(/"/g, '""')}"`,
        `"${(team.description || '').replace(/"/g, '""')}"`,
        team._count.memberships,
        team._count.projects,
        team.createdAt.toISOString(),
        team.updatedAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function exportCycles(workspaceId: string, format: 'json' | 'csv'): Promise<string> {
  const cycles = await db.cycle.findMany({
    where: {
      team: {
        workspaceId,
      },
    },
    include: {
      team: { select: { id: true, name: true } },
      _count: {
        select: {
          issues: true,
        },
      },
    },
    orderBy: { startDate: 'desc' },
  });

  if (format === 'json') {
    return JSON.stringify(cycles, null, 2);
  }

  const csvLines = [
    'ID,Name,Team,Start Date,End Date,Issue Count,Created,Updated',
    ...cycles.map(cycle => {
      const fields = [
        cycle.id,
        `"${cycle.name.replace(/"/g, '""')}"`,
        cycle.team.name,
        cycle.startDate.toISOString(),
        cycle.endDate.toISOString(),
        cycle._count.issues,
        cycle.createdAt.toISOString(),
        cycle.updatedAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function exportComments(
  workspaceId: string,
  issueId: string,
  format: 'json' | 'csv'
): Promise<string> {
  const comments = await db.comment.findMany({
    where: {
      issueId,
      issue: {
        project: {
          team: {
            workspaceId,
          },
        },
      },
    },
    include: {
      author: { select: { id: true, name: true, email: true } },
      reactions: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (format === 'json') {
    return JSON.stringify(comments, null, 2);
  }

  const csvLines = [
    'ID,Author,Content,Reactions,Created,Updated',
    ...comments.map(comment => {
      const reactionSummary = comment.reactions
        .map(r => `${r.emoji}:${r.user.name}`)
        .join(';');
      const fields = [
        comment.id,
        comment.author.name,
        `"${comment.content.replace(/"/g, '""')}"`,
        `"${reactionSummary}"`,
        comment.createdAt.toISOString(),
        comment.updatedAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function exportWorkspaceData(
  workspaceId: string,
  format: 'json' | 'csv'
): Promise<Record<string, string>> {
  const [issues, projects, teams, cycles] = await Promise.all([
    exportIssues({ workspaceId, format, entityType: 'issues', includeRelations: true }),
    exportProjects(workspaceId, format),
    exportTeams(workspaceId, format),
    exportCycles(workspaceId, format),
  ]);

  return {
    issues,
    projects,
    teams,
    cycles,
  };
}

export async function generateExportFilename(
  entityType: string,
  format: 'json' | 'csv',
  workspaceId: string
): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const workspace = await db.workspace.findUnique({
    where: { id: workspaceId },
    select: { slug: true },
  });

  const workspaceSlug = workspace?.slug || 'workspace';
  return `cinderpath-${workspaceSlug}-${entityType}-${timestamp}.${format}`;
}

export async function exportActivityFeed(
  workspaceId: string,
  format: 'json' | 'csv',
  filters?: {
    userId?: string;
    issueId?: string;
    type?: string;
    startDate?: Date;
    endDate?: Date;
  }
): Promise<string> {
  const where: any = { workspaceId };

  if (filters) {
    if (filters.userId) where.userId = filters.userId;
    if (filters.issueId) where.issueId = filters.issueId;
    if (filters.type) where.type = filters.type;
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = filters.startDate;
      if (filters.endDate) where.createdAt.lte = filters.endDate;
    }
  }

  const activities = await db.activityEvent.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      issue: { select: { id: true, identifier: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 1000,
  });

  if (format === 'json') {
    return JSON.stringify(activities, null, 2);
  }

  const csvLines = [
    'ID,Type,User,Issue,Metadata,Created',
    ...activities.map(activity => {
      const fields = [
        activity.id,
        activity.type,
        activity.user.name,
        activity.issue ? `${activity.issue.identifier}: ${activity.issue.title}` : '',
        `"${JSON.stringify(activity.metadata).replace(/"/g, '""')}"`,
        activity.createdAt.toISOString(),
      ];
      return fields.join(',');
    }),
  ];

  return csvLines.join('\n');
}
