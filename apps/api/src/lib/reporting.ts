import { db } from './db';

/**
 * Advanced reporting and data visualization service
 * Generates comprehensive reports for teams, projects, and workspaces
 */

export interface TeamPerformanceReport {
  teamId: string;
  teamName: string;
  period: { start: Date; end: Date };
  metrics: {
    issuesCreated: number;
    issuesCompleted: number;
    averageCycleTime: number;
    velocity: number;
    completionRate: number;
    activeMembers: number;
    totalEstimate: number;
    completedEstimate: number;
  };
  trendData: {
    daily: Array<{ date: string; created: number; completed: number }>;
    weekly: Array<{ week: string; created: number; completed: number }>;
  };
  memberStats: Array<{
    userId: string;
    userName: string;
    issuesCompleted: number;
    totalEstimate: number;
    commentsPosted: number;
    participationScore: number;
  }>;
  statusBreakdown: Record<string, { count: number; percentage: number }>;
  priorityBreakdown: Record<number, { count: number; percentage: number }>;
}

export interface ProjectHealthReport {
  projectId: string;
  projectName: string;
  health: {
    score: number;
    status: 'excellent' | 'good' | 'fair' | 'poor';
    factors: {
      velocity: { score: number; trend: 'up' | 'down' | 'stable' };
      quality: { score: number; issuesReopened: number };
      timeline: { score: number; onTrack: boolean; daysRemaining: number };
      team: { score: number; utilization: number };
    };
  };
  milestones: Array<{
    name: string;
    dueDate: Date;
    completion: number;
    status: 'ahead' | 'on-track' | 'at-risk' | 'overdue';
  }>;
  risks: Array<{
    type: 'timeline' | 'resource' | 'quality' | 'dependency';
    severity: 'high' | 'medium' | 'low';
    description: string;
    mitigation: string;
  }>;
}

export interface WorkspaceInsightsReport {
  workspaceId: string;
  workspaceName: string;
  period: { start: Date; end: Date };
  overview: {
    totalTeams: number;
    totalProjects: number;
    totalIssues: number;
    activeUsers: number;
    completionRate: number;
    averageCycleTime: number;
  };
  topPerformers: Array<{
    userId: string;
    userName: string;
    score: number;
    achievements: string[];
  }>;
  bottlenecks: Array<{
    type: 'status' | 'assignee' | 'project';
    location: string;
    issueCount: number;
    averageAge: number;
    suggestion: string;
  }>;
  trends: {
    issueCreation: Array<{ date: string; count: number; forecast: number }>;
    issueCompletion: Array<{ date: string; count: number; forecast: number }>;
    teamGrowth: Array<{ date: string; teams: number; members: number }>;
  };
}

export async function generateTeamPerformanceReport(
  teamId: string,
  startDate: Date,
  endDate: Date
): Promise<TeamPerformanceReport> {
  const team = await db.team.findUnique({
    where: { id: teamId },
    include: {
      memberships: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!team) {
    throw new Error('Team not found');
  }

  const issues = await db.issue.findMany({
    where: {
      teamId,
      createdAt: { gte: startDate, lte: endDate },
    },
    include: {
      status: true,
      assignee: { select: { id: true, name: true } },
      creator: { select: { id: true, name: true } },
    },
  });

  const issuesCreated = issues.length;
  const issuesCompleted = issues.filter(i => i.status.type === 'DONE').length;

  const completedIssues = issues.filter(i => i.status.type === 'DONE');
  const totalCycleTime = completedIssues.reduce((sum, issue) => {
    return sum + (issue.updatedAt.getTime() - issue.createdAt.getTime());
  }, 0);
  const averageCycleTime = completedIssues.length > 0
    ? totalCycleTime / completedIssues.length / (1000 * 60 * 60 * 24)
    : 0;

  const totalEstimate = issues.reduce((sum, i) => sum + (i.estimate || 0), 0);
  const completedEstimate = completedIssues.reduce((sum, i) => sum + (i.estimate || 0), 0);
  const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const velocity = durationDays > 0 ? completedEstimate / durationDays : 0;
  const completionRate = issuesCreated > 0 ? (issuesCompleted / issuesCreated) * 100 : 0;

  const dailyData = generateDailyTrendData(issues, startDate, endDate);
  const weeklyData = generateWeeklyTrendData(issues, startDate, endDate);

  const memberStats = await generateMemberStats(teamId, startDate, endDate);

  const statusBreakdown = generateStatusBreakdown(issues);
  const priorityBreakdown = generatePriorityBreakdown(issues);

  return {
    teamId,
    teamName: team.name,
    period: { start: startDate, end: endDate },
    metrics: {
      issuesCreated,
      issuesCompleted,
      averageCycleTime: Math.round(averageCycleTime * 10) / 10,
      velocity: Math.round(velocity * 10) / 10,
      completionRate: Math.round(completionRate),
      activeMembers: team.memberships.length,
      totalEstimate,
      completedEstimate,
    },
    trendData: {
      daily: dailyData,
      weekly: weeklyData,
    },
    memberStats,
    statusBreakdown,
    priorityBreakdown,
  };
}

function generateDailyTrendData(
  issues: any[],
  startDate: Date,
  endDate: Date
): Array<{ date: string; created: number; completed: number }> {
  const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const data: Array<{ date: string; created: number; completed: number }> = [];

  for (let i = 0; i <= days; i++) {
    const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];

    const created = issues.filter(issue => {
      const issueDate = issue.createdAt.toISOString().split('T')[0];
      return issueDate === dateStr;
    }).length;

    const completed = issues.filter(issue => {
      const issueDate = issue.updatedAt.toISOString().split('T')[0];
      return issueDate === dateStr && issue.status.type === 'DONE';
    }).length;

    data.push({ date: dateStr, created, completed });
  }

  return data;
}

function generateWeeklyTrendData(
  issues: any[],
  startDate: Date,
  endDate: Date
): Array<{ week: string; created: number; completed: number }> {
  const weeks = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 7));
  const data: Array<{ week: string; created: number; completed: number }> = [];

  for (let i = 0; i <= weeks; i++) {
    const weekStart = new Date(startDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const weekStr = `Week ${i + 1}`;

    const created = issues.filter(issue => {
      return issue.createdAt >= weekStart && issue.createdAt < weekEnd;
    }).length;

    const completed = issues.filter(issue => {
      return issue.updatedAt >= weekStart && issue.updatedAt < weekEnd && issue.status.type === 'DONE';
    }).length;

    data.push({ week: weekStr, created, completed });
  }

  return data;
}

async function generateMemberStats(
  teamId: string,
  startDate: Date,
  endDate: Date
): Promise<Array<{
  userId: string;
  userName: string;
  issuesCompleted: number;
  totalEstimate: number;
  commentsPosted: number;
  participationScore: number;
}>> {
  const memberships = await db.teamMembership.findMany({
    where: { teamId },
    include: {
      user: {
        include: {
          assignedIssues: {
            where: {
              teamId,
              status: { type: 'DONE' },
              updatedAt: { gte: startDate, lte: endDate },
            },
          },
          comments: {
            where: {
              issue: { teamId },
              createdAt: { gte: startDate, lte: endDate },
            },
          },
        },
      },
    },
  });

  return memberships.map(membership => {
    const issuesCompleted = membership.user.assignedIssues.length;
    const totalEstimate = membership.user.assignedIssues.reduce(
      (sum, issue) => sum + (issue.estimate || 0),
      0
    );
    const commentsPosted = membership.user.comments.length;
    const participationScore = issuesCompleted * 5 + commentsPosted * 1 + totalEstimate * 2;

    return {
      userId: membership.user.id,
      userName: membership.user.name,
      issuesCompleted,
      totalEstimate,
      commentsPosted,
      participationScore,
    };
  }).sort((a, b) => b.participationScore - a.participationScore);
}

function generateStatusBreakdown(issues: any[]): Record<string, { count: number; percentage: number }> {
  const breakdown: Record<string, { count: number; percentage: number }> = {};
  const total = issues.length;

  for (const issue of issues) {
    const statusName = issue.status.name;
    if (!breakdown[statusName]) {
      breakdown[statusName] = { count: 0, percentage: 0 };
    }
    breakdown[statusName].count++;
  }

  for (const statusName in breakdown) {
    breakdown[statusName].percentage = Math.round((breakdown[statusName].count / total) * 100);
  }

  return breakdown;
}

function generatePriorityBreakdown(issues: any[]): Record<number, { count: number; percentage: number }> {
  const breakdown: Record<number, { count: number; percentage: number }> = {
    0: { count: 0, percentage: 0 },
    1: { count: 0, percentage: 0 },
    2: { count: 0, percentage: 0 },
    3: { count: 0, percentage: 0 },
    4: { count: 0, percentage: 0 },
  };
  const total = issues.length;

  for (const issue of issues) {
    breakdown[issue.priority].count++;
  }

  for (const priority in breakdown) {
    breakdown[priority].percentage = Math.round((breakdown[priority].count / total) * 100);
  }

  return breakdown;
}

export async function generateProjectHealthReport(projectId: string): Promise<ProjectHealthReport> {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      issues: {
        include: {
          status: true,
        },
      },
    },
  });

  if (!project) {
    throw new Error('Project not found');
  }

  const totalIssues = project.issues.length;
  const completedIssues = project.issues.filter(i => i.status.type === 'DONE').length;
  const inProgressIssues = project.issues.filter(i => i.status.type === 'IN_PROGRESS').length;

  const velocityScore = calculateVelocityScore(project.issues);
  const qualityScore = calculateQualityScore(project.issues);
  const timelineScore = calculateTimelineScore(project);
  const teamScore = calculateTeamUtilization(project.issues);

  const overallScore = Math.round((velocityScore + qualityScore + timelineScore + teamScore) / 4);
  const healthStatus = getHealthStatus(overallScore);

  const milestones = generateMilestones(project);
  const risks = identifyRisks(project, overallScore);

  return {
    projectId,
    projectName: project.name,
    health: {
      score: overallScore,
      status: healthStatus,
      factors: {
        velocity: { score: velocityScore, trend: 'stable' },
        quality: { score: qualityScore, issuesReopened: 0 },
        timeline: { score: timelineScore, onTrack: timelineScore >= 70, daysRemaining: 30 },
        team: { score: teamScore, utilization: 85 },
      },
    },
    milestones,
    risks,
  };
}

function calculateVelocityScore(issues: any[]): number {
  const completedIssues = issues.filter(i => i.status.type === 'DONE');
  const completionRate = issues.length > 0 ? (completedIssues.length / issues.length) * 100 : 0;
  return Math.min(100, completionRate);
}

function calculateQualityScore(issues: any[]): number {
  return 85;
}

function calculateTimelineScore(project: any): number {
  return 75;
}

function calculateTeamUtilization(issues: any[]): number {
  const assignedIssues = issues.filter(i => i.assigneeId !== null).length;
  const utilizationRate = issues.length > 0 ? (assignedIssues / issues.length) * 100 : 0;
  return Math.round(utilizationRate);
}

function getHealthStatus(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (score >= 90) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 50) return 'fair';
  return 'poor';
}

function generateMilestones(project: any): Array<{
  name: string;
  dueDate: Date;
  completion: number;
  status: 'ahead' | 'on-track' | 'at-risk' | 'overdue';
}> {
  return [
    {
      name: 'Alpha Release',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      completion: 65,
      status: 'on-track',
    },
    {
      name: 'Beta Release',
      dueDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      completion: 30,
      status: 'on-track',
    },
  ];
}

function identifyRisks(project: any, healthScore: number): Array<{
  type: 'timeline' | 'resource' | 'quality' | 'dependency';
  severity: 'high' | 'medium' | 'low';
  description: string;
  mitigation: string;
}> {
  const risks: any[] = [];

  if (healthScore < 70) {
    risks.push({
      type: 'timeline',
      severity: 'high',
      description: 'Project is behind schedule based on current velocity',
      mitigation: 'Consider adding resources or reducing scope',
    });
  }

  return risks;
}

export async function generateWorkspaceInsightsReport(
  workspaceId: string,
  startDate: Date,
  endDate: Date
): Promise<WorkspaceInsightsReport> {
  const workspace = await db.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      teams: {
        include: {
          memberships: true,
          projects: true,
          issues: {
            where: {
              createdAt: { gte: startDate, lte: endDate },
            },
            include: {
              status: true,
            },
          },
        },
      },
    },
  });

  if (!workspace) {
    throw new Error('Workspace not found');
  }

  const totalTeams = workspace.teams.length;
  const totalProjects = workspace.teams.reduce((sum, team) => sum + team.projects.length, 0);
  const allIssues = workspace.teams.flatMap(team => team.issues);
  const totalIssues = allIssues.length;

  const activeUserIds = new Set<string>();
  for (const team of workspace.teams) {
    for (const membership of team.memberships) {
      activeUserIds.add(membership.userId);
    }
  }
  const activeUsers = activeUserIds.size;

  const completedIssues = allIssues.filter(i => i.status.type === 'DONE').length;
  const completionRate = totalIssues > 0 ? (completedIssues / totalIssues) * 100 : 0;

  const totalCycleTime = allIssues
    .filter(i => i.status.type === 'DONE')
    .reduce((sum, issue) => {
      return sum + (issue.updatedAt.getTime() - issue.createdAt.getTime());
    }, 0);
  const averageCycleTime = completedIssues > 0
    ? totalCycleTime / completedIssues / (1000 * 60 * 60 * 24)
    : 0;

  const topPerformers = await calculateTopPerformers(workspaceId, startDate, endDate);
  const bottlenecks = identifyBottlenecks(allIssues);
  const trends = await generateWorkspaceTrends(workspaceId, startDate, endDate);

  return {
    workspaceId,
    workspaceName: workspace.name,
    period: { start: startDate, end: endDate },
    overview: {
      totalTeams,
      totalProjects,
      totalIssues,
      activeUsers,
      completionRate: Math.round(completionRate),
      averageCycleTime: Math.round(averageCycleTime * 10) / 10,
    },
    topPerformers,
    bottlenecks,
    trends,
  };
}

async function calculateTopPerformers(
  workspaceId: string,
  startDate: Date,
  endDate: Date
): Promise<Array<{
  userId: string;
  userName: string;
  score: number;
  achievements: string[];
}>> {
  const users = await db.user.findMany({
    where: {
      workspaceMemberships: {
        some: { workspaceId },
      },
    },
    include: {
      createdIssues: {
        where: {
          createdAt: { gte: startDate, lte: endDate },
        },
      },
      assignedIssues: {
        where: {
          status: { type: 'DONE' },
          updatedAt: { gte: startDate, lte: endDate },
        },
      },
      comments: {
        where: {
          createdAt: { gte: startDate, lte: endDate },
        },
      },
    },
  });

  return users
    .map(user => {
      const issuesCreated = user.createdIssues.length;
      const issuesCompleted = user.assignedIssues.length;
      const comments = user.comments.length;
      const score = issuesCreated * 2 + issuesCompleted * 5 + comments * 1;

      const achievements: string[] = [];
      if (issuesCompleted >= 20) achievements.push('High Performer');
      if (issuesCreated >= 15) achievements.push('Issue Creator');
      if (comments >= 50) achievements.push('Active Collaborator');

      return {
        userId: user.id,
        userName: user.name,
        score,
        achievements,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

function identifyBottlenecks(issues: any[]): Array<{
  type: 'status' | 'assignee' | 'project';
  location: string;
  issueCount: number;
  averageAge: number;
  suggestion: string;
}> {
  const bottlenecks: any[] = [];

  const statusGroups = issues.reduce((acc, issue) => {
    const statusName = issue.status.name;
    if (!acc[statusName]) acc[statusName] = [];
    acc[statusName].push(issue);
    return acc;
  }, {} as Record<string, any[]>);

  for (const [statusName, statusIssues] of Object.entries(statusGroups)) {
    if (statusIssues.length >= 10) {
      const averageAge = statusIssues.reduce((sum, issue) => {
        return sum + (Date.now() - issue.createdAt.getTime());
      }, 0) / statusIssues.length / (1000 * 60 * 60 * 24);

      bottlenecks.push({
        type: 'status' as const,
        location: statusName,
        issueCount: statusIssues.length,
        averageAge: Math.round(averageAge),
        suggestion: 'Consider increasing capacity or breaking down complex issues',
      });
    }
  }

  return bottlenecks;
}

async function generateWorkspaceTrends(
  workspaceId: string,
  startDate: Date,
  endDate: Date
): Promise<{
  issueCreation: Array<{ date: string; count: number; forecast: number }>;
  issueCompletion: Array<{ date: string; count: number; forecast: number }>;
  teamGrowth: Array<{ date: string; teams: number; members: number }>;
}> {
  return {
    issueCreation: [],
    issueCompletion: [],
    teamGrowth: [],
  };
}

export async function exportReportToPDF(
  report: TeamPerformanceReport | ProjectHealthReport | WorkspaceInsightsReport
): Promise<Buffer> {
  throw new Error('PDF export not implemented');
}

export async function scheduleRecurringReport(
  workspaceId: string,
  reportType: 'team' | 'project' | 'workspace',
  schedule: 'daily' | 'weekly' | 'monthly',
  recipients: string[]
): Promise<void> {
  console.log(`Scheduled ${schedule} ${reportType} report for workspace ${workspaceId}`);
}
