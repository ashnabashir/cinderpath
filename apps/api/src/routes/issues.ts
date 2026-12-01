import { type FastifyInstance } from 'fastify';
import { issueSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';
import { broadcastToWorkspace } from '../lib/websocket.js';

export async function issueRoutes(fastify: FastifyInstance) {
  fastify.get('/issues', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const query = issueSchema.list.parse(request.query);

    const where: Record<string, unknown> = {
      team: { workspaceId },
    };

    if (query.teamId) where.teamId = query.teamId;
    if (query.statusId) where.statusId = query.statusId;
    if (query.assigneeId) where.assigneeId = query.assigneeId;
    if (query.projectId) where.projectId = query.projectId;
    if (query.cycleId) where.cycleId = query.cycleId;
    if (query.priority !== undefined) where.priority = query.priority;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const issues = await db.issue.findMany({
      where: where as never,
      include: {
        status: true,
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        team: {
          select: { id: true, name: true, key: true },
        },
        project: {
          select: { id: true, name: true },
        },
        cycle: {
          select: { id: true, name: true },
        },
        labels: {
          include: { label: true },
        },
        _count: {
          select: { comments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: query.limit || 50,
      skip: query.offset || 0,
    });

    return { issues };
  });

  fastify.post('/issues', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const body = issueSchema.create.parse(request.body);

    const team = await db.team.findFirst({
      where: { id: body.teamId, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    const lastIssue = await db.issue.findFirst({
      where: { teamId: body.teamId },
      orderBy: { number: 'desc' },
      select: { number: true },
    });

    const number = (lastIssue?.number || 0) + 1;

    let statusId = body.statusId;
    if (!statusId) {
      const defaultStatus = await db.workflowStatus.findFirst({
        where: { teamId: body.teamId, type: 'backlog' },
      });
      if (defaultStatus) {
        statusId = defaultStatus.id;
      }
    }

    if (!statusId) {
      throw new Error('No status provided and no default status found');
    }

    const issue = await db.issue.create({
      data: {
        teamId: body.teamId,
        number,
        title: body.title,
        description: body.description,
        statusId,
        assigneeId: body.assigneeId,
        creatorId: userId,
        projectId: body.projectId,
        cycleId: body.cycleId,
        priority: body.priority ?? 0,
        estimate: body.estimate,
      },
      include: {
        status: true,
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        team: {
          select: { id: true, name: true, key: true },
        },
      },
    });

    await db.activityEvent.create({
      data: {
        workspaceId,
        actorId: userId,
        issueId: issue.id,
        eventType: 'issue_created',
        metadata: { title: issue.title },
      },
    });

    if (body.assigneeId && body.assigneeId !== userId) {
      await db.notification.create({
        data: {
          userId: body.assigneeId,
          issueId: issue.id,
          eventType: 'issue_assigned',
          metadata: { assignedBy: userId },
        },
      });
    }

    broadcastToWorkspace(workspaceId, 'issue:created', issue);

    return { issue };
  });

  fastify.get('/issues/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const issue = await db.issue.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
      include: {
        status: true,
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        team: {
          select: { id: true, name: true, key: true },
        },
        project: {
          select: { id: true, name: true },
        },
        cycle: {
          select: { id: true, name: true, startDate: true, endDate: true },
        },
        labels: {
          include: { label: true },
        },
        comments: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatar: true },
            },
            reactions: {
              include: {
                user: {
                  select: { id: true, name: true, email: true, avatar: true },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    return { issue };
  });

  fastify.patch('/issues/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = issueSchema.update.parse(request.body);

    const issue = await db.issue.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    const updated = await db.issue.update({
      where: { id },
      data: body,
      include: {
        status: true,
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        team: {
          select: { id: true, name: true, key: true },
        },
      },
    });

    if (body.statusId && body.statusId !== issue.statusId) {
      await db.activityEvent.create({
        data: {
          workspaceId,
          actorId: userId,
          issueId: id,
          eventType: 'issue_status_changed',
          metadata: { from: issue.statusId, to: body.statusId },
        },
      });
    }

    if (body.assigneeId !== undefined && body.assigneeId !== issue.assigneeId) {
      await db.activityEvent.create({
        data: {
          workspaceId,
          actorId: userId,
          issueId: id,
          eventType: body.assigneeId ? 'issue_assigned' : 'issue_unassigned',
          metadata: { assigneeId: body.assigneeId },
        },
      });

      if (body.assigneeId && body.assigneeId !== userId) {
        await db.notification.create({
          data: {
            userId: body.assigneeId,
            issueId: id,
            eventType: 'issue_assigned',
            metadata: { assignedBy: userId },
          },
        });
      }
    }

    broadcastToWorkspace(workspaceId, 'issue:updated', updated);

    return { issue: updated };
  });

  fastify.delete('/issues/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const issue = await db.issue.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    await db.issue.delete({ where: { id } });

    await db.activityEvent.create({
      data: {
        workspaceId,
        actorId: userId,
        issueId: null,
        eventType: 'issue_deleted',
        metadata: { issueId: id, title: issue.title },
      },
    });

    broadcastToWorkspace(workspaceId, 'issue:deleted', { id });

    return { success: true };
  });
}
