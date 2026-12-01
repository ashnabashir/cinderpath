import { db } from './db.js';

export interface TeamMetrics {
  totalIssues: number;
  openIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  avgCompletionTime: number | null;
  issuesByPriority: Record<number, number>;
  issuesByStatus: Array<{ statusId: string; statusName: string; count: number }>;
}

export async function getTeamMetrics(
  teamId: string,
  workspaceId: string
): Promise<TeamMetrics> {
  const team = await db.team.findFirst({
    where: { id: teamId, workspaceId },
  });

  if (!team) {
    throw new Error('Team not found');
  }

  const [issues, statuses] = await Promise.all([
    db.issue.findMany({
      where: { teamId },
      include: {
        status: true,
      },
    }),
    db.workflowStatus.findMany({
      where: { teamId },
      orderBy: { position: 'asc' },
    }),
  ]);

  const totalIssues = issues.length;
  const completedIssues = issues.filter((i) => i.status.type === 'completed').length;
  const openIssues = issues.filter(
    (i) => i.status.type !== 'completed' && i.status.type !== 'canceled'
  ).length;
  const inProgressIssues = issues.filter((i) => i.status.type === 'started').length;

  const completedWithTimes = issues.filter(
    (i) => i.status.type === 'completed' && i.createdAt && i.updatedAt
  );

  let avgCompletionTime: number | null = null;
  if (completedWithTimes.length > 0) {
    const totalTime = completedWithTimes.reduce((sum, issue) => {
      const timeDiff = issue.updatedAt.getTime() - issue.createdAt.getTime();
      return sum + timeDiff;
    }, 0);
    avgCompletionTime = totalTime / completedWithTimes.length;
  }

  const issuesByPriority: Record<number, number> = {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  };

  for (const issue of issues) {
    issuesByPriority[issue.priority] = (issuesByPriority[issue.priority] || 0) + 1;
  }

  const issuesByStatus = statuses.map((status) => ({
    statusId: status.id,
    statusName: status.name,
    count: issues.filter((i) => i.statusId === status.id).length,
  }));

  return {
    totalIssues,
    openIssues,
    completedIssues,
    inProgressIssues,
    avgCompletionTime,
    issuesByPriority,
    issuesByStatus,
  };
}

export interface CycleMetrics {
  totalIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  todoIssues: number;
  completionPercentage: number;
  daysRemaining: number;
  estimateTotal: number;
  estimateCompleted: number;
  velocity: number | null;
}

export async function getCycleMetrics(
  cycleId: string,
  workspaceId: string
): Promise<CycleMetrics> {
  const cycle = await db.cycle.findFirst({
    where: {
      id: cycleId,
      team: { workspaceId },
    },
    include: {
      issues: {
        include: {
          status: true,
        },
      },
    },
  });

  if (!cycle) {
    throw new Error('Cycle not found');
  }

  const totalIssues = cycle.issues.length;
  const completedIssues = cycle.issues.filter((i) => i.status.type === 'completed').length;
  const inProgressIssues = cycle.issues.filter((i) => i.status.type === 'started').length;
  const todoIssues = cycle.issues.filter(
    (i) => i.status.type === 'unstarted' || i.status.type === 'backlog'
  ).length;

  const completionPercentage =
    totalIssues > 0 ? Math.round((completedIssues / totalIssues) * 100) : 0;

  const now = new Date();
  const daysRemaining = Math.max(
    0,
    Math.ceil((cycle.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  );

  const estimateTotal = cycle.issues.reduce((sum, issue) => sum + (issue.estimate || 0), 0);
  const estimateCompleted = cycle.issues
    .filter((i) => i.status.type === 'completed')
    .reduce((sum, issue) => sum + (issue.estimate || 0), 0);

  const cycleDuration = Math.ceil(
    (cycle.endDate.getTime() - cycle.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const daysElapsed = Math.min(
    cycleDuration,
    Math.ceil((now.getTime() - cycle.startDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  const velocity = daysElapsed > 0 ? completedIssues / daysElapsed : null;

  return {
    totalIssues,
    completedIssues,
    inProgressIssues,
    todoIssues,
    completionPercentage,
    daysRemaining,
    estimateTotal,
    estimateCompleted,
    velocity,
  };
}

export interface ProjectMetrics {
  totalIssues: number;
  openIssues: number;
  completedIssues: number;
  contributors: number;
  recentActivity: number;
}

export async function getProjectMetrics(
  projectId: string,
  workspaceId: string
): Promise<ProjectMetrics> {
  const project = await db.project.findFirst({
    where: {
      id: projectId,
      team: { workspaceId },
    },
    include: {
      issues: {
        include: {
          status: true,
          creator: true,
          assignee: true,
        },
      },
    },
  });

  if (!project) {
    throw new Error('Project not found');
  }

  const totalIssues = project.issues.length;
  const completedIssues = project.issues.filter((i) => i.status.type === 'completed').length;
  const openIssues = project.issues.filter(
    (i) => i.status.type !== 'completed' && i.status.type !== 'canceled'
  ).length;

  const contributorIds = new Set<string>();
  for (const issue of project.issues) {
    contributorIds.add(issue.creatorId);
    if (issue.assigneeId) {
      contributorIds.add(issue.assigneeId);
    }
  }

  const contributors = contributorIds.size;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentActivity = project.issues.filter(
    (i) => i.updatedAt > sevenDaysAgo
  ).length;

  return {
    totalIssues,
    openIssues,
    completedIssues,
    contributors,
    recentActivity,
  };
}

export interface WorkspaceMetrics {
  totalTeams: number;
  totalProjects: number;
  totalIssues: number;
  totalUsers: number;
  activeUsers: number;
  issuesCreatedThisWeek: number;
  issuesCompletedThisWeek: number;
}

export async function getWorkspaceMetrics(workspaceId: string): Promise<WorkspaceMetrics> {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const [
    totalTeams,
    totalProjects,
    totalIssues,
    totalUsers,
    activeUsers,
    issuesCreatedThisWeek,
    issuesCompletedThisWeek,
  ] = await Promise.all([
    db.team.count({ where: { workspaceId } }),
    db.project.count({
      where: {
        team: { workspaceId },
      },
    }),
    db.issue.count({
      where: {
        team: { workspaceId },
      },
    }),
    db.workspaceMembership.count({ where: { workspaceId } }),
    db.user.count({
      where: {
        workspaceMemberships: {
          some: { workspaceId },
        },
        createdIssues: {
          some: {
            createdAt: {
              gte: oneWeekAgo,
            },
            team: { workspaceId },
          },
        },
      },
    }),
    db.issue.count({
      where: {
        team: { workspaceId },
        createdAt: {
          gte: oneWeekAgo,
        },
      },
    }),
    db.issue.count({
      where: {
        team: { workspaceId },
        status: {
          type: 'completed',
        },
        updatedAt: {
          gte: oneWeekAgo,
        },
      },
    }),
  ]);

  return {
    totalTeams,
    totalProjects,
    totalIssues,
    totalUsers,
    activeUsers,
    issuesCreatedThisWeek,
    issuesCompletedThisWeek,
  };
}
