import { db } from './db';
import { createNotification } from './notifications';

export interface SLAPolicy {
  id: string;
  name: string;
  workspaceId: string;
  priority: number;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  escalationEnabled: boolean;
  escalationTimeMinutes?: number;
  escalationAssigneeId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SLAViolation {
  id: string;
  issueId: string;
  policyId: string;
  violationType: 'RESPONSE' | 'RESOLUTION';
  expectedAt: Date;
  actualAt?: Date;
  escalated: boolean;
  createdAt: Date;
}

export async function createSLAPolicy(data: {
  name: string;
  workspaceId: string;
  priority: number;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  escalationEnabled: boolean;
  escalationTimeMinutes?: number;
  escalationAssigneeId?: string;
}): Promise<SLAPolicy> {
  const policy = await db.sLAPolicy.create({
    data,
  });

  return policy;
}

export async function getSLAPoliciesForWorkspace(workspaceId: string): Promise<SLAPolicy[]> {
  return await db.sLAPolicy.findMany({
    where: { workspaceId },
    orderBy: { priority: 'desc' },
  });
}

export async function calculateSLADeadline(
  issueId: string,
  priority: number,
  createdAt: Date
): Promise<{ responseDeadline: Date; resolutionDeadline: Date; policyId?: string }> {
  const issue = await db.issue.findUnique({
    where: { id: issueId },
    include: {
      project: {
        include: {
          team: {
            include: {
              workspace: true,
            },
          },
        },
      },
    },
  });

  if (!issue) {
    throw new Error('Issue not found');
  }

  const workspaceId = issue.project.team.workspace.id;
  const policies = await getSLAPoliciesForWorkspace(workspaceId);

  const applicablePolicy = policies.find(p => p.priority === priority);

  if (!applicablePolicy) {
    const defaultResponse = 24 * 60;
    const defaultResolution = 7 * 24 * 60;

    return {
      responseDeadline: new Date(createdAt.getTime() + defaultResponse * 60 * 1000),
      resolutionDeadline: new Date(createdAt.getTime() + defaultResolution * 60 * 1000),
    };
  }

  return {
    responseDeadline: new Date(
      createdAt.getTime() + applicablePolicy.responseTimeMinutes * 60 * 1000
    ),
    resolutionDeadline: new Date(
      createdAt.getTime() + applicablePolicy.resolutionTimeMinutes * 60 * 1000
    ),
    policyId: applicablePolicy.id,
  };
}

export async function checkSLAViolations(): Promise<SLAViolation[]> {
  const now = new Date();
  const violations: SLAViolation[] = [];

  const openIssues = await db.issue.findMany({
    where: {
      OR: [
        { status: { type: { in: ['BACKLOG', 'TODO', 'IN_PROGRESS'] } } },
      ],
    },
    include: {
      status: true,
      project: {
        include: {
          team: {
            include: {
              workspace: true,
            },
          },
        },
      },
      assignee: true,
    },
  });

  for (const issue of openIssues) {
    const workspaceId = issue.project.team.workspace.id;
    const policies = await getSLAPoliciesForWorkspace(workspaceId);
    const policy = policies.find(p => p.priority === issue.priority);

    if (!policy) continue;

    const responseDeadline = new Date(
      issue.createdAt.getTime() + policy.responseTimeMinutes * 60 * 1000
    );
    const resolutionDeadline = new Date(
      issue.createdAt.getTime() + policy.resolutionTimeMinutes * 60 * 1000
    );

    const hasResponse = issue.assignee !== null;

    if (!hasResponse && now > responseDeadline) {
      const existingViolation = await db.sLAViolation.findFirst({
        where: {
          issueId: issue.id,
          policyId: policy.id,
          violationType: 'RESPONSE',
        },
      });

      if (!existingViolation) {
        const violation = await db.sLAViolation.create({
          data: {
            issueId: issue.id,
            policyId: policy.id,
            violationType: 'RESPONSE',
            expectedAt: responseDeadline,
            escalated: false,
          },
        });

        violations.push(violation);

        await createNotification({
          userId: issue.project.team.workspace.ownerId,
          type: 'SLA_VIOLATION',
          title: `SLA violation: ${issue.identifier}`,
          message: `Issue "${issue.title}" has violated SLA response time`,
          link: `/issues/${issue.id}`,
          workspaceId,
        });

        if (policy.escalationEnabled && policy.escalationAssigneeId) {
          const escalationDeadline = new Date(
            responseDeadline.getTime() + (policy.escalationTimeMinutes || 0) * 60 * 1000
          );

          if (now > escalationDeadline) {
            await db.issue.update({
              where: { id: issue.id },
              data: { assigneeId: policy.escalationAssigneeId },
            });

            await db.sLAViolation.update({
              where: { id: violation.id },
              data: { escalated: true },
            });

            await createNotification({
              userId: policy.escalationAssigneeId,
              type: 'ISSUE_ASSIGNED',
              title: `Escalated: ${issue.identifier}`,
              message: `Issue "${issue.title}" has been escalated to you due to SLA violation`,
              link: `/issues/${issue.id}`,
              workspaceId,
            });
          }
        }
      }
    }

    const isResolved = issue.status.type === 'DONE' || issue.status.type === 'CANCELLED';

    if (!isResolved && now > resolutionDeadline) {
      const existingViolation = await db.sLAViolation.findFirst({
        where: {
          issueId: issue.id,
          policyId: policy.id,
          violationType: 'RESOLUTION',
        },
      });

      if (!existingViolation) {
        const violation = await db.sLAViolation.create({
          data: {
            issueId: issue.id,
            policyId: policy.id,
            violationType: 'RESOLUTION',
            expectedAt: resolutionDeadline,
            escalated: false,
          },
        });

        violations.push(violation);

        await createNotification({
          userId: issue.project.team.workspace.ownerId,
          type: 'SLA_VIOLATION',
          title: `SLA violation: ${issue.identifier}`,
          message: `Issue "${issue.title}" has violated SLA resolution time`,
          link: `/issues/${issue.id}`,
          workspaceId,
        });
      }
    }
  }

  return violations;
}

export async function getSLAViolationsForIssue(issueId: string): Promise<SLAViolation[]> {
  return await db.sLAViolation.findMany({
    where: { issueId },
    include: {
      policy: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getSLAMetricsForWorkspace(workspaceId: string) {
  const policies = await getSLAPoliciesForWorkspace(workspaceId);
  const violations = await db.sLAViolation.findMany({
    where: {
      issue: {
        project: {
          team: {
            workspaceId,
          },
        },
      },
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    include: {
      issue: true,
      policy: true,
    },
  });

  const totalIssues = await db.issue.count({
    where: {
      project: {
        team: {
          workspaceId,
        },
      },
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
  });

  const complianceRate = totalIssues > 0
    ? ((totalIssues - violations.length) / totalIssues) * 100
    : 100;

  const violationsByType = violations.reduce((acc, v) => {
    acc[v.violationType] = (acc[v.violationType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const violationsByPriority = violations.reduce((acc, v) => {
    const priority = v.issue.priority;
    acc[priority] = (acc[priority] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  return {
    totalViolations: violations.length,
    complianceRate: Math.round(complianceRate),
    violationsByType,
    violationsByPriority,
    policies: policies.length,
    averageResponseTime: await calculateAverageResponseTime(workspaceId),
    averageResolutionTime: await calculateAverageResolutionTime(workspaceId),
  };
}

async function calculateAverageResponseTime(workspaceId: string): Promise<number> {
  const issues = await db.issue.findMany({
    where: {
      project: {
        team: {
          workspaceId,
        },
      },
      assigneeId: { not: null },
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    select: {
      createdAt: true,
      updatedAt: true,
    },
  });

  if (issues.length === 0) return 0;

  const totalTime = issues.reduce((sum, issue) => {
    return sum + (issue.updatedAt.getTime() - issue.createdAt.getTime());
  }, 0);

  return Math.round(totalTime / issues.length / (60 * 1000));
}

async function calculateAverageResolutionTime(workspaceId: string): Promise<number> {
  const issues = await db.issue.findMany({
    where: {
      project: {
        team: {
          workspaceId,
        },
      },
      status: { type: { in: ['DONE', 'CANCELLED'] } },
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    select: {
      createdAt: true,
      updatedAt: true,
    },
  });

  if (issues.length === 0) return 0;

  const totalTime = issues.reduce((sum, issue) => {
    return sum + (issue.updatedAt.getTime() - issue.createdAt.getTime());
  }, 0);

  return Math.round(totalTime / issues.length / (60 * 1000));
}
