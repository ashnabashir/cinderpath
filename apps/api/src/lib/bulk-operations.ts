import { db } from './db';
import { createActivityEvent } from './activity';
import { createNotification } from './notifications';
import { triggerAutomations } from './automation';

export interface BulkOperationResult {
  success: boolean;
  processedCount: number;
  failedCount: number;
  errors: Array<{ issueId: string; error: string }>;
}

export async function bulkUpdateStatus(
  issueIds: string[],
  statusId: string,
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
        select: { statusId: true },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      const oldStatusId = issue.statusId;

      await db.issue.update({
        where: { id: issueId },
        data: { statusId },
      });

      await createActivityEvent({
        type: 'ISSUE_STATUS_CHANGED',
        userId,
        workspaceId,
        issueId,
        metadata: {
          from: oldStatusId,
          to: statusId,
          bulk: true,
        },
      });

      await triggerAutomations(issueId, 'STATUS_CHANGED', oldStatusId, statusId, userId);

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkUpdateAssignee(
  issueIds: string[],
  assigneeId: string | null,
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
        select: { assigneeId: true, identifier: true, title: true },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      const oldAssigneeId = issue.assigneeId;

      await db.issue.update({
        where: { id: issueId },
        data: { assigneeId },
      });

      await createActivityEvent({
        type: 'ISSUE_ASSIGNED',
        userId,
        workspaceId,
        issueId,
        metadata: {
          from: oldAssigneeId,
          to: assigneeId,
          bulk: true,
        },
      });

      if (assigneeId) {
        await createNotification({
          userId: assigneeId,
          type: 'ISSUE_ASSIGNED',
          title: `Assigned: ${issue.identifier}`,
          message: `You were assigned to "${issue.title}"`,
          link: `/issues/${issueId}`,
          workspaceId,
        });
      }

      await triggerAutomations(issueId, 'ASSIGNEE_CHANGED', oldAssigneeId, assigneeId, userId);

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkUpdatePriority(
  issueIds: string[],
  priority: number,
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
        select: { priority: true },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      const oldPriority = issue.priority;

      await db.issue.update({
        where: { id: issueId },
        data: { priority },
      });

      await createActivityEvent({
        type: 'ISSUE_PRIORITY_CHANGED',
        userId,
        workspaceId,
        issueId,
        metadata: {
          from: oldPriority,
          to: priority,
          bulk: true,
        },
      });

      await triggerAutomations(issueId, 'PRIORITY_CHANGED', oldPriority, priority, userId);

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkAddLabels(
  issueIds: string[],
  labelIds: string[],
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      for (const labelId of labelIds) {
        const existing = await db.issueLabel.findUnique({
          where: {
            issueId_labelId: {
              issueId,
              labelId,
            },
          },
        });

        if (!existing) {
          await db.issueLabel.create({
            data: {
              issueId,
              labelId,
            },
          });

          await createActivityEvent({
            type: 'LABEL_ADDED',
            userId,
            workspaceId,
            issueId,
            metadata: {
              labelId,
              bulk: true,
            },
          });

          await triggerAutomations(issueId, 'LABEL_ADDED', null, labelId, userId);
        }
      }

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkRemoveLabels(
  issueIds: string[],
  labelIds: string[],
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      for (const labelId of labelIds) {
        await db.issueLabel.deleteMany({
          where: {
            issueId,
            labelId,
          },
        });

        await createActivityEvent({
          type: 'LABEL_REMOVED',
          userId,
          workspaceId,
          issueId,
          metadata: {
            labelId,
            bulk: true,
          },
        });
      }

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkMoveToCycle(
  issueIds: string[],
  cycleId: string | null,
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
        select: { cycleId: true },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      const oldCycleId = issue.cycleId;

      await db.issue.update({
        where: { id: issueId },
        data: { cycleId },
      });

      await createActivityEvent({
        type: 'ISSUE_MOVED',
        userId,
        workspaceId,
        issueId,
        metadata: {
          from: oldCycleId,
          to: cycleId,
          type: 'cycle',
          bulk: true,
        },
      });

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkDelete(
  issueIds: string[],
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
        select: { identifier: true },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      await db.comment.deleteMany({ where: { issueId } });
      await db.issueLabel.deleteMany({ where: { issueId } });
      await db.activityEvent.deleteMany({ where: { issueId } });

      await db.issue.delete({ where: { id: issueId } });

      await createActivityEvent({
        type: 'ISSUE_DELETED',
        userId,
        workspaceId,
        issueId: null,
        metadata: {
          identifier: issue.identifier,
          bulk: true,
        },
      });

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function bulkArchive(
  issueIds: string[],
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  const result: BulkOperationResult = {
    success: true,
    processedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const issueId of issueIds) {
    try {
      const issue = await db.issue.findUnique({
        where: { id: issueId },
      });

      if (!issue) {
        result.failedCount++;
        result.errors.push({ issueId, error: 'Issue not found' });
        continue;
      }

      await db.issue.update({
        where: { id: issueId },
        data: { archivedAt: new Date() },
      });

      await createActivityEvent({
        type: 'ISSUE_ARCHIVED',
        userId,
        workspaceId,
        issueId,
        metadata: {
          bulk: true,
        },
      });

      result.processedCount++;
    } catch (error) {
      result.failedCount++;
      result.errors.push({
        issueId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      result.success = false;
    }
  }

  return result;
}

export async function executeBulkOperation(
  operation: 'updateStatus' | 'updateAssignee' | 'updatePriority' | 'addLabels' | 'removeLabels' | 'moveToCycle' | 'delete' | 'archive',
  issueIds: string[],
  params: Record<string, any>,
  userId: string,
  workspaceId: string
): Promise<BulkOperationResult> {
  if (issueIds.length === 0) {
    return {
      success: false,
      processedCount: 0,
      failedCount: 0,
      errors: [{ issueId: '', error: 'No issues provided' }],
    };
  }

  if (issueIds.length > 100) {
    return {
      success: false,
      processedCount: 0,
      failedCount: 0,
      errors: [{ issueId: '', error: 'Cannot process more than 100 issues at once' }],
    };
  }

  switch (operation) {
    case 'updateStatus':
      return await bulkUpdateStatus(issueIds, params.statusId, userId, workspaceId);
    case 'updateAssignee':
      return await bulkUpdateAssignee(issueIds, params.assigneeId, userId, workspaceId);
    case 'updatePriority':
      return await bulkUpdatePriority(issueIds, params.priority, userId, workspaceId);
    case 'addLabels':
      return await bulkAddLabels(issueIds, params.labelIds, userId, workspaceId);
    case 'removeLabels':
      return await bulkRemoveLabels(issueIds, params.labelIds, userId, workspaceId);
    case 'moveToCycle':
      return await bulkMoveToCycle(issueIds, params.cycleId, userId, workspaceId);
    case 'delete':
      return await bulkDelete(issueIds, userId, workspaceId);
    case 'archive':
      return await bulkArchive(issueIds, userId, workspaceId);
    default:
      return {
        success: false,
        processedCount: 0,
        failedCount: 0,
        errors: [{ issueId: '', error: `Unknown operation: ${operation}` }],
      };
  }
}
