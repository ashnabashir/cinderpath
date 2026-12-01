import { db } from './db';
import { createNotification } from './notifications';
import { createActivityEvent } from './activity';

export interface AutomationRule {
  id: string;
  name: string;
  workspaceId: string;
  teamId?: string;
  enabled: boolean;
  triggerType: 'STATUS_CHANGED' | 'ASSIGNEE_CHANGED' | 'PRIORITY_CHANGED' | 'LABEL_ADDED' | 'COMMENT_ADDED';
  triggerConditions: Record<string, unknown>;
  actions: AutomationAction[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AutomationAction {
  type: 'SET_STATUS' | 'SET_ASSIGNEE' | 'ADD_LABEL' | 'SEND_NOTIFICATION' | 'ADD_COMMENT' | 'SET_PRIORITY';
  params: Record<string, unknown>;
}

export interface AutomationExecution {
  id: string;
  ruleId: string;
  issueId: string;
  success: boolean;
  error?: string;
  actionsExecuted: number;
  createdAt: Date;
}

export async function createAutomationRule(data: {
  name: string;
  workspaceId: string;
  teamId?: string;
  enabled: boolean;
  triggerType: AutomationRule['triggerType'];
  triggerConditions: Record<string, unknown>;
  actions: AutomationAction[];
}): Promise<AutomationRule> {
  const rule = await db.automationRule.create({
    data: {
      ...data,
      triggerConditions: data.triggerConditions as any,
      actions: data.actions as any,
    },
  });

  return rule;
}

export async function getAutomationRules(workspaceId: string, teamId?: string): Promise<AutomationRule[]> {
  return await db.automationRule.findMany({
    where: {
      workspaceId,
      teamId: teamId || undefined,
      enabled: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function evaluateTrigger(
  rule: AutomationRule,
  issue: any,
  changeType: string,
  oldValue: unknown,
  newValue: unknown
): Promise<boolean> {
  if (rule.triggerType !== changeType) {
    return false;
  }

  const conditions = rule.triggerConditions;

  if (rule.triggerType === 'STATUS_CHANGED') {
    if (conditions.fromStatusId && oldValue !== conditions.fromStatusId) {
      return false;
    }
    if (conditions.toStatusId && newValue !== conditions.toStatusId) {
      return false;
    }
  }

  if (rule.triggerType === 'ASSIGNEE_CHANGED') {
    if (conditions.fromAssigneeId && oldValue !== conditions.fromAssigneeId) {
      return false;
    }
    if (conditions.toAssigneeId && newValue !== conditions.toAssigneeId) {
      return false;
    }
  }

  if (rule.triggerType === 'PRIORITY_CHANGED') {
    if (conditions.fromPriority !== undefined && oldValue !== conditions.fromPriority) {
      return false;
    }
    if (conditions.toPriority !== undefined && newValue !== conditions.toPriority) {
      return false;
    }
  }

  if (rule.triggerType === 'LABEL_ADDED') {
    if (conditions.labelId && newValue !== conditions.labelId) {
      return false;
    }
  }

  if (conditions.projectId && issue.projectId !== conditions.projectId) {
    return false;
  }

  if (conditions.teamId && issue.project?.teamId !== conditions.teamId) {
    return false;
  }

  return true;
}

export async function executeAutomationActions(
  rule: AutomationRule,
  issueId: string,
  userId: string
): Promise<AutomationExecution> {
  const execution: AutomationExecution = {
    id: '',
    ruleId: rule.id,
    issueId,
    success: true,
    actionsExecuted: 0,
    createdAt: new Date(),
  };

  try {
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

    for (const action of rule.actions) {
      try {
        await executeAction(action, issue, userId);
        execution.actionsExecuted++;
      } catch (error) {
        console.error('Action execution failed:', error);
        execution.success = false;
        execution.error = error instanceof Error ? error.message : 'Unknown error';
      }
    }

    const record = await db.automationExecution.create({
      data: {
        ruleId: rule.id,
        issueId,
        success: execution.success,
        error: execution.error,
        actionsExecuted: execution.actionsExecuted,
      },
    });

    execution.id = record.id;

    await createActivityEvent({
      type: 'AUTOMATION_EXECUTED',
      userId,
      workspaceId: issue.project.team.workspaceId,
      issueId,
      metadata: {
        ruleName: rule.name,
        actionsExecuted: execution.actionsExecuted,
      },
    });
  } catch (error) {
    execution.success = false;
    execution.error = error instanceof Error ? error.message : 'Unknown error';
  }

  return execution;
}

async function executeAction(action: AutomationAction, issue: any, userId: string): Promise<void> {
  const workspaceId = issue.project.team.workspaceId;

  switch (action.type) {
    case 'SET_STATUS':
      if (!action.params.statusId) {
        throw new Error('statusId is required for SET_STATUS action');
      }
      await db.issue.update({
        where: { id: issue.id },
        data: { statusId: action.params.statusId as string },
      });
      await createActivityEvent({
        type: 'ISSUE_STATUS_CHANGED',
        userId,
        workspaceId,
        issueId: issue.id,
        metadata: {
          from: issue.statusId,
          to: action.params.statusId,
          automated: true,
        },
      });
      break;

    case 'SET_ASSIGNEE':
      if (!action.params.assigneeId) {
        throw new Error('assigneeId is required for SET_ASSIGNEE action');
      }
      await db.issue.update({
        where: { id: issue.id },
        data: { assigneeId: action.params.assigneeId as string },
      });
      await createActivityEvent({
        type: 'ISSUE_ASSIGNED',
        userId,
        workspaceId,
        issueId: issue.id,
        metadata: {
          assigneeId: action.params.assigneeId,
          automated: true,
        },
      });
      await createNotification({
        userId: action.params.assigneeId as string,
        type: 'ISSUE_ASSIGNED',
        title: `Assigned: ${issue.identifier}`,
        message: `You were automatically assigned to "${issue.title}"`,
        link: `/issues/${issue.id}`,
        workspaceId,
      });
      break;

    case 'ADD_LABEL':
      if (!action.params.labelId) {
        throw new Error('labelId is required for ADD_LABEL action');
      }
      await db.issueLabel.create({
        data: {
          issueId: issue.id,
          labelId: action.params.labelId as string,
        },
      });
      await createActivityEvent({
        type: 'LABEL_ADDED',
        userId,
        workspaceId,
        issueId: issue.id,
        metadata: {
          labelId: action.params.labelId,
          automated: true,
        },
      });
      break;

    case 'SEND_NOTIFICATION':
      if (!action.params.targetUserId || !action.params.message) {
        throw new Error('targetUserId and message are required for SEND_NOTIFICATION action');
      }
      await createNotification({
        userId: action.params.targetUserId as string,
        type: 'AUTOMATION',
        title: action.params.title as string || 'Automation notification',
        message: action.params.message as string,
        link: `/issues/${issue.id}`,
        workspaceId,
      });
      break;

    case 'ADD_COMMENT':
      if (!action.params.content) {
        throw new Error('content is required for ADD_COMMENT action');
      }
      await db.comment.create({
        data: {
          content: action.params.content as string,
          issueId: issue.id,
          authorId: userId,
          automated: true,
        },
      });
      await createActivityEvent({
        type: 'COMMENT_ADDED',
        userId,
        workspaceId,
        issueId: issue.id,
        metadata: {
          automated: true,
        },
      });
      break;

    case 'SET_PRIORITY':
      if (action.params.priority === undefined) {
        throw new Error('priority is required for SET_PRIORITY action');
      }
      await db.issue.update({
        where: { id: issue.id },
        data: { priority: action.params.priority as number },
      });
      await createActivityEvent({
        type: 'ISSUE_PRIORITY_CHANGED',
        userId,
        workspaceId,
        issueId: issue.id,
        metadata: {
          from: issue.priority,
          to: action.params.priority,
          automated: true,
        },
      });
      break;

    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }
}

export async function triggerAutomations(
  issueId: string,
  changeType: AutomationRule['triggerType'],
  oldValue: unknown,
  newValue: unknown,
  userId: string
): Promise<AutomationExecution[]> {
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
    return [];
  }

  const workspaceId = issue.project.team.workspaceId;
  const teamId = issue.project.teamId;

  const rules = await getAutomationRules(workspaceId, teamId);

  const executions: AutomationExecution[] = [];

  for (const rule of rules) {
    const shouldTrigger = await evaluateTrigger(rule, issue, changeType, oldValue, newValue);

    if (shouldTrigger) {
      const execution = await executeAutomationActions(rule, issueId, userId);
      executions.push(execution);
    }
  }

  return executions;
}

export async function getAutomationExecutions(
  workspaceId: string,
  limit: number = 50
): Promise<AutomationExecution[]> {
  return await db.automationExecution.findMany({
    where: {
      issue: {
        project: {
          team: {
            workspaceId,
          },
        },
      },
    },
    include: {
      rule: true,
      issue: {
        select: {
          id: true,
          identifier: true,
          title: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}
