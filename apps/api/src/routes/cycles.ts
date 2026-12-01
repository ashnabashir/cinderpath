import { type FastifyInstance } from 'fastify';
import { cycleSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function cycleRoutes(fastify: FastifyInstance) {
  fastify.get('/cycles', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { teamId } = request.query as { teamId?: string };

    const cycles = await db.cycle.findMany({
      where: {
        team: { workspaceId },
        ...(teamId && { teamId }),
      },
      include: {
        team: { select: { id: true, name: true, key: true } },
        _count: { select: { issues: true } },
      },
      orderBy: { startDate: 'desc' },
    });

    return { cycles };
  });

  fastify.post('/cycles', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const body = cycleSchema.create.parse(request.body);

    const team = await db.team.findFirst({
      where: { id: body.teamId, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    const cycle = await db.cycle.create({
      data: {
        teamId: body.teamId,
        name: body.name,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
      },
    });

    return { cycle };
  });

  fastify.get('/cycles/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const cycle = await db.cycle.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
      include: {
        team: { select: { id: true, name: true, key: true } },
      },
    });

    if (!cycle) {
      throw new Error('Cycle not found');
    }

    return { cycle };
  });

  fastify.patch('/cycles/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = cycleSchema.update.parse(request.body);

    const cycle = await db.cycle.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!cycle) {
      throw new Error('Cycle not found');
    }

    const data: Record<string, unknown> = {};
    if (body.name) data.name = body.name;
    if (body.startDate) data.startDate = new Date(body.startDate);
    if (body.endDate) data.endDate = new Date(body.endDate);

    const updated = await db.cycle.update({
      where: { id },
      data,
    });

    return { cycle: updated };
  });

  fastify.delete('/cycles/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const cycle = await db.cycle.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!cycle) {
      throw new Error('Cycle not found');
    }

    await db.cycle.delete({ where: { id } });

    return { success: true };
  });
}
