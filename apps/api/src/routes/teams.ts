import { type FastifyInstance } from 'fastify';
import { teamSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function teamRoutes(fastify: FastifyInstance) {
  fastify.get('/teams', async (request) => {
    const { workspaceId } = requireWorkspace(request);

    const teams = await db.team.findMany({
      where: { workspaceId },
      include: {
        _count: {
          select: { memberships: true, issues: true },
        },
      },
    });

    return { teams };
  });

  fastify.post('/teams', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const body = teamSchema.create.parse(request.body);

    const team = await db.team.create({
      data: {
        workspaceId,
        name: body.name,
        key: body.key,
        memberships: {
          create: { userId },
        },
      },
    });

    return { team };
  });

  fastify.get('/teams/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const team = await db.team.findFirst({
      where: { id, workspaceId },
      include: {
        memberships: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatar: true },
            },
          },
        },
      },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    return { team };
  });

  fastify.patch('/teams/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = teamSchema.update.parse(request.body);

    const team = await db.team.updateMany({
      where: { id, workspaceId },
      data: body,
    });

    if (team.count === 0) {
      throw new Error('Team not found');
    }

    const updated = await db.team.findUnique({ where: { id } });

    return { team: updated };
  });

  fastify.post('/teams/:id/members', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = teamSchema.addMember.parse(request.body);

    const team = await db.team.findFirst({
      where: { id, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    const membership = await db.teamMembership.create({
      data: {
        teamId: id,
        userId: body.userId,
      },
    });

    return { membership };
  });

  fastify.delete('/teams/:id/members/:userId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id, userId } = request.params as { id: string; userId: string };

    const team = await db.team.findFirst({
      where: { id, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    await db.teamMembership.delete({
      where: {
        teamId_userId: { teamId: id, userId },
      },
    });

    return { success: true };
  });
}
