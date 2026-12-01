import { db } from './db';

export interface AuditLogEntry {
  id: string;
  userId: string;
  workspaceId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: Record<string, { old: unknown; new: unknown }>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export async function createAuditLog(data: {
  userId: string;
  workspaceId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: Record<string, { old: unknown; new: unknown }>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}): Promise<AuditLogEntry> {
  const entry = await db.auditLog.create({
    data: {
      ...data,
      changes: (data.changes || {}) as any,
      metadata: (data.metadata || {}) as any,
    },
  });

  return entry;
}

export async function getAuditLogs(params: {
  workspaceId: string;
  userId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const where: any = {
    workspaceId: params.workspaceId,
  };

  if (params.userId) {
    where.userId = params.userId;
  }

  if (params.entityType) {
    where.entityType = params.entityType;
  }

  if (params.entityId) {
    where.entityId = params.entityId;
  }

  if (params.action) {
    where.action = params.action;
  }

  if (params.startDate || params.endDate) {
    where.createdAt = {};
    if (params.startDate) {
      where.createdAt.gte = params.startDate;
    }
    if (params.endDate) {
      where.createdAt.lte = params.endDate;
    }
  }

  const [logs, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: params.limit || 50,
      skip: params.offset || 0,
    }),
    db.auditLog.count({ where }),
  ]);

  return { logs, total };
}

export async function getAuditLogsByEntity(
  entityType: string,
  entityId: string
): Promise<AuditLogEntry[]> {
  return await db.auditLog.findMany({
    where: {
      entityType,
      entityId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getAuditLogsByUser(
  userId: string,
  workspaceId: string,
  limit: number = 50
): Promise<AuditLogEntry[]> {
  return await db.auditLog.findMany({
    where: {
      userId,
      workspaceId,
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function getRecentAuditLogs(
  workspaceId: string,
  limit: number = 100
): Promise<AuditLogEntry[]> {
  return await db.auditLog.findMany({
    where: { workspaceId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function logIssueChange(
  userId: string,
  workspaceId: string,
  issueId: string,
  action: string,
  changes: Record<string, { old: unknown; new: unknown }>,
  request?: { ip?: string; headers?: Record<string, string> }
): Promise<void> {
  await createAuditLog({
    userId,
    workspaceId,
    action,
    entityType: 'ISSUE',
    entityId: issueId,
    changes,
    ipAddress: request?.ip,
    userAgent: request?.headers?.['user-agent'],
  });
}

export async function logWorkspaceChange(
  userId: string,
  workspaceId: string,
  action: string,
  changes: Record<string, { old: unknown; new: unknown }>,
  request?: { ip?: string; headers?: Record<string, string> }
): Promise<void> {
  await createAuditLog({
    userId,
    workspaceId,
    action,
    entityType: 'WORKSPACE',
    entityId: workspaceId,
    changes,
    ipAddress: request?.ip,
    userAgent: request?.headers?.['user-agent'],
  });
}

export async function logTeamChange(
  userId: string,
  workspaceId: string,
  teamId: string,
  action: string,
  changes: Record<string, { old: unknown; new: unknown }>,
  request?: { ip?: string; headers?: Record<string, string> }
): Promise<void> {
  await createAuditLog({
    userId,
    workspaceId,
    action,
    entityType: 'TEAM',
    entityId: teamId,
    changes,
    ipAddress: request?.ip,
    userAgent: request?.headers?.['user-agent'],
  });
}

export async function logProjectChange(
  userId: string,
  workspaceId: string,
  projectId: string,
  action: string,
  changes: Record<string, { old: unknown; new: unknown }>,
  request?: { ip?: string; headers?: Record<string, string> }
): Promise<void> {
  await createAuditLog({
    userId,
    workspaceId,
    action,
    entityType: 'PROJECT',
    entityId: projectId,
    changes,
    ipAddress: request?.ip,
    userAgent: request?.headers?.['user-agent'],
  });
}

export async function getAuditStats(workspaceId: string, days: number = 30): Promise<{
  totalActions: number;
  actionsByType: Record<string, number>;
  actionsByUser: Record<string, number>;
  actionsByEntity: Record<string, number>;
  dailyActivity: Array<{ date: string; count: number }>;
}> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const logs = await db.auditLog.findMany({
    where: {
      workspaceId,
      createdAt: { gte: startDate },
    },
    include: {
      user: {
        select: {
          name: true,
        },
      },
    },
  });

  const actionsByType = logs.reduce((acc, log) => {
    acc[log.action] = (acc[log.action] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const actionsByUser = logs.reduce((acc, log) => {
    const userName = log.user.name || log.userId;
    acc[userName] = (acc[userName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const actionsByEntity = logs.reduce((acc, log) => {
    acc[log.entityType] = (acc[log.entityType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const dailyActivity = Array.from({ length: days }, (_, i) => {
    const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    const count = logs.filter(log => {
      const logDate = log.createdAt.toISOString().split('T')[0];
      return logDate === dateStr;
    }).length;
    return { date: dateStr, count };
  });

  return {
    totalActions: logs.length,
    actionsByType,
    actionsByUser,
    actionsByEntity,
    dailyActivity,
  };
}

export function formatAuditLogMessage(entry: AuditLogEntry): string {
  const changeDetails = Object.entries(entry.changes || {})
    .map(([field, { old: oldVal, new: newVal }]) => {
      return `${field}: ${JSON.stringify(oldVal)} → ${JSON.stringify(newVal)}`;
    })
    .join(', ');

  return `${entry.action} on ${entry.entityType} ${entry.entityId}${changeDetails ? `: ${changeDetails}` : ''}`;
}

export async function exportAuditLogs(
  workspaceId: string,
  format: 'json' | 'csv',
  filters?: {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    entityType?: string;
  }
): Promise<string> {
  const { logs } = await getAuditLogs({
    workspaceId,
    ...filters,
    limit: 10000,
  });

  if (format === 'json') {
    return JSON.stringify(logs, null, 2);
  }

  const csvLines = [
    'ID,Timestamp,User,Action,Entity Type,Entity ID,Changes,IP Address,User Agent',
    ...logs.map(log => {
      const changes = JSON.stringify(log.changes).replace(/"/g, '""');
      return [
        log.id,
        log.createdAt.toISOString(),
        log.userId,
        log.action,
        log.entityType,
        log.entityId,
        `"${changes}"`,
        log.ipAddress || '',
        log.userAgent || '',
      ].join(',');
    }),
  ];

  return csvLines.join('\n');
}
