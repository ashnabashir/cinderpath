import { db } from './db';

export interface TimeSeriesDataPoint {
  date: string;
  value: number;
}

export interface TeamVelocityData {
  teamId: string;
  teamName: string;
  cycleId: string;
  cycleName: string;
  issuesCompleted: number;
  estimateCompleted: number;
  velocity: number;
}

export interface BurndownData {
  cycleId: string;
  cycleName: string;
  startDate: Date;
  endDate: Date;
  dataPoints: Array<{
    date: string;
    planned: number;
    actual: number;
  }>;
}

export interface WorkloadDistribution {
  userId: string;
  userName: string;
  assignedIssues: number;
  totalEstimate: number;
  completedIssues: number;
  completedEstimate: number;
}

export async function calculateTeamVelocity(
  teamId: string,
  cycleId: string
): Promise<TeamVelocityData | null> {
  const cycle = await db.cycle.findUnique({
    where: { id: cycleId },
    include: {
      team: {
        select: { name: true },
      },
    },
  });

  if (!cycle) {
    return null;
  }

  const completedIssues = await db.issue.findMany({
    where: {
      teamId,
      cycleId,
      status: {
        type: 'DONE',
      },
    },
    select: {
      estimate: true,
    },
  });

  const issuesCompleted = completedIssues.length;
  const estimateCompleted = completedIssues.reduce(
    (sum, issue) => sum + (issue.estimate || 0),
    0
  );

  const cycleDurationDays = Math.ceil(
    (cycle.endDate.getTime() - cycle.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const velocity = cycleDurationDays > 0 ? estimateCompleted / cycleDurationDays : 0;

  return {
    teamId,
    teamName: cycle.team.name,
    cycleId,
    cycleName: cycle.name,
    issuesCompleted,
    estimateCompleted,
    velocity: Math.round(velocity * 10) / 10,
  };
}

export async function generateBurndownChart(cycleId: string): Promise<BurndownData | null> {
  const cycle = await db.cycle.findUnique({
    where: { id: cycleId },
    include: {
      issues: {
        include: {
          status: true,
        },
      },
    },
  });

  if (!cycle) {
    return null;
  }

  const totalEstimate = cycle.issues.reduce(
    (sum, issue) => sum + (issue.estimate || 0),
    0
  );

  const cycleDurationDays = Math.ceil(
    (cycle.endDate.getTime() - cycle.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const dataPoints: Array<{ date: string; planned: number; actual: number }> = [];

  for (let day = 0; day <= cycleDurationDays; day++) {
    const date = new Date(cycle.startDate.getTime() + day * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];

    const plannedRemaining = totalEstimate - (totalEstimate / cycleDurationDays) * day;

    const completedByDate = cycle.issues.filter(issue =>
      issue.status.type === 'DONE' &&
      issue.updatedAt <= date
    );

    const completedEstimate = completedByDate.reduce(
      (sum, issue) => sum + (issue.estimate || 0),
      0
    );

    const actualRemaining = totalEstimate - completedEstimate;

    dataPoints.push({
      date: dateStr,
      planned: Math.max(0, Math.round(plannedRemaining)),
      actual: Math.max(0, Math.round(actualRemaining)),
    });
  }

  return {
    cycleId,
    cycleName: cycle.name,
    startDate: cycle.startDate,
    endDate: cycle.endDate,
    dataPoints,
  };
}

export async function calculateWorkloadDistribution(
  teamId: string,
  cycleId?: string
): Promise<WorkloadDistribution[]> {
  const where: any = { teamId };
  if (cycleId) {
    where.cycleId = cycleId;
  }

  const issues = await db.issue.findMany({
    where,
    include: {
      assignee: {
        select: {
          id: true,
          name: true,
        },
      },
      status: true,
    },
  });

  const workloadMap = new Map<string, {
    userId: string;
    userName: string;
    assignedIssues: number;
    totalEstimate: number;
    completedIssues: number;
    completedEstimate: number;
  }>();

  for (const issue of issues) {
    if (!issue.assignee) continue;

    const existing = workloadMap.get(issue.assignee.id) || {
      userId: issue.assignee.id,
      userName: issue.assignee.name,
      assignedIssues: 0,
      totalEstimate: 0,
      completedIssues: 0,
      completedEstimate: 0,
    };

    existing.assignedIssues++;
    existing.totalEstimate += issue.estimate || 0;

    if (issue.status.type === 'DONE') {
      existing.completedIssues++;
      existing.completedEstimate += issue.estimate || 0;
    }

    workloadMap.set(issue.assignee.id, existing);
  }

  return Array.from(workloadMap.values()).sort(
    (a, b) => b.totalEstimate - a.totalEstimate
  );
}

export async function getIssueCreationTrend(
  workspaceId: string,
  days: number = 30
): Promise<TimeSeriesDataPoint[]> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const issues = await db.issue.findMany({
    where: {
      team: {
        workspaceId,
      },
      createdAt: {
        gte: startDate,
      },
    },
    select: {
      createdAt: true,
    },
  });

  const dataMap = new Map<string, number>();

  for (let day = 0; day <= days; day++) {
    const date = new Date(startDate.getTime() + day * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    dataMap.set(dateStr, 0);
  }

  for (const issue of issues) {
    const dateStr = issue.createdAt.toISOString().split('T')[0];
    dataMap.set(dateStr, (dataMap.get(dateStr) || 0) + 1);
  }

  return Array.from(dataMap.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getIssueCompletionTrend(
  workspaceId: string,
  days: number = 30
): Promise<TimeSeriesDataPoint[]> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const issues = await db.issue.findMany({
    where: {
      team: {
        workspaceId,
      },
      status: {
        type: 'DONE',
      },
      updatedAt: {
        gte: startDate,
      },
    },
    select: {
      updatedAt: true,
    },
  });

  const dataMap = new Map<string, number>();

  for (let day = 0; day <= days; day++) {
    const date = new Date(startDate.getTime() + day * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    dataMap.set(dateStr, 0);
  }

  for (const issue of issues) {
    const dateStr = issue.updatedAt.toISOString().split('T')[0];
    dataMap.set(dateStr, (dataMap.get(dateStr) || 0) + 1);
  }

  return Array.from(dataMap.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function calculateCycleTime(
  workspaceId: string,
  teamId?: string,
  days: number = 30
): Promise<{ average: number; median: number; p90: number }> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const where: any = {
    team: { workspaceId },
    status: { type: 'DONE' },
    updatedAt: { gte: startDate },
  };

  if (teamId) {
    where.teamId = teamId;
  }

  const issues = await db.issue.findMany({
    where,
    select: {
      createdAt: true,
      updatedAt: true,
    },
  });

  if (issues.length === 0) {
    return { average: 0, median: 0, p90: 0 };
  }

  const cycleTimes = issues
    .map(issue => (issue.updatedAt.getTime() - issue.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    .sort((a, b) => a - b);

  const average = cycleTimes.reduce((sum, time) => sum + time, 0) / cycleTimes.length;
  const median = cycleTimes[Math.floor(cycleTimes.length / 2)];
  const p90Index = Math.floor(cycleTimes.length * 0.9);
  const p90 = cycleTimes[p90Index];

  return {
    average: Math.round(average * 10) / 10,
    median: Math.round(median * 10) / 10,
    p90: Math.round(p90 * 10) / 10,
  };
}

export async function getTopContributors(
  workspaceId: string,
  limit: number = 10
): Promise<Array<{
  userId: string;
  userName: string;
  issuesCreated: number;
  issuesCompleted: number;
  commentsPosted: number;
  score: number;
}>> {
  const teamIds = await db.team.findMany({
    where: { workspaceId },
    select: { id: true },
  });

  const userStats = await db.user.findMany({
    where: {
      workspaceMemberships: {
        some: { workspaceId },
      },
    },
    select: {
      id: true,
      name: true,
      createdIssues: {
        where: {
          teamId: { in: teamIds.map(t => t.id) },
        },
        select: { id: true },
      },
      assignedIssues: {
        where: {
          teamId: { in: teamIds.map(t => t.id) },
          status: { type: 'DONE' },
        },
        select: { id: true },
      },
      comments: {
        where: {
          issue: {
            teamId: { in: teamIds.map(t => t.id) },
          },
        },
        select: { id: true },
      },
    },
  });

  const contributors = userStats.map(user => {
    const issuesCreated = user.createdIssues.length;
    const issuesCompleted = user.assignedIssues.length;
    const commentsPosted = user.comments.length;

    const score = issuesCreated * 2 + issuesCompleted * 3 + commentsPosted * 1;

    return {
      userId: user.id,
      userName: user.name,
      issuesCreated,
      issuesCompleted,
      commentsPosted,
      score,
    };
  });

  return contributors
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function getIssuesByPriority(
  workspaceId: string,
  teamId?: string
): Promise<Record<number, number>> {
  const where: any = {
    team: { workspaceId },
  };

  if (teamId) {
    where.teamId = teamId;
  }

  const issues = await db.issue.findMany({
    where,
    select: {
      priority: true,
    },
  });

  const distribution: Record<number, number> = {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  };

  for (const issue of issues) {
    distribution[issue.priority]++;
  }

  return distribution;
}

export async function getIssuesByStatus(
  workspaceId: string,
  teamId?: string
): Promise<Record<string, { count: number; statusName: string; statusType: string }>> {
  const where: any = {
    team: { workspaceId },
  };

  if (teamId) {
    where.teamId = teamId;
  }

  const issues = await db.issue.findMany({
    where,
    include: {
      status: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });

  const distribution: Record<string, { count: number; statusName: string; statusType: string }> = {};

  for (const issue of issues) {
    const key = issue.status.id;
    if (!distribution[key]) {
      distribution[key] = {
        count: 0,
        statusName: issue.status.name,
        statusType: issue.status.type,
      };
    }
    distribution[key].count++;
  }

  return distribution;
}

export async function calculateTeamHealth(teamId: string): Promise<{
  score: number;
  metrics: {
    velocity: number;
    burnRate: number;
    completionRate: number;
    averageCycleTime: number;
  };
}> {
  const activeCycle = await db.cycle.findFirst({
    where: {
      teamId,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
    },
  });

  if (!activeCycle) {
    return {
      score: 0,
      metrics: {
        velocity: 0,
        burnRate: 0,
        completionRate: 0,
        averageCycleTime: 0,
      },
    };
  }

  const velocityData = await calculateTeamVelocity(teamId, activeCycle.id);
  const velocity = velocityData?.velocity || 0;

  const totalIssues = await db.issue.count({
    where: { teamId, cycleId: activeCycle.id },
  });

  const completedIssues = await db.issue.count({
    where: { teamId, cycleId: activeCycle.id, status: { type: 'DONE' } },
  });

  const completionRate = totalIssues > 0 ? (completedIssues / totalIssues) * 100 : 0;

  const cycleDurationDays = Math.ceil(
    (activeCycle.endDate.getTime() - activeCycle.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const daysElapsed = Math.ceil(
    (Date.now() - activeCycle.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const expectedCompletion = (daysElapsed / cycleDurationDays) * 100;
  const burnRate = expectedCompletion > 0 ? (completionRate / expectedCompletion) * 100 : 0;

  const cycleTime = await calculateCycleTime('', teamId, 30);

  let score = 0;
  if (velocity > 5) score += 25;
  else if (velocity > 3) score += 15;
  else if (velocity > 1) score += 5;

  if (burnRate >= 90) score += 25;
  else if (burnRate >= 70) score += 15;
  else if (burnRate >= 50) score += 5;

  if (completionRate >= 80) score += 25;
  else if (completionRate >= 60) score += 15;
  else if (completionRate >= 40) score += 5;

  if (cycleTime.average < 3) score += 25;
  else if (cycleTime.average < 7) score += 15;
  else if (cycleTime.average < 14) score += 5;

  return {
    score: Math.min(100, score),
    metrics: {
      velocity: Math.round(velocity * 10) / 10,
      burnRate: Math.round(burnRate),
      completionRate: Math.round(completionRate),
      averageCycleTime: cycleTime.average,
    },
  };
}
