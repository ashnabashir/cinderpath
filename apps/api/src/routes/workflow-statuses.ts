import { type FastifyInstance } from 'fastify';
import { workflowStatusSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function workflowStatusRoutes(fastify: FastifyInstance) {
  fastify.get('/workflow-statuses', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { teamId } = request.query as { teamId?: string };

    const statuses = await db.workflowStatus.findMany({
      where: {
        team: { workspaceId },
        ...(teamId && { teamId }),
      },
      orderBy: { position: 'asc' },
    });

    return { statuses };
  });

  fastify.post('/workflow-statuses', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const body = workflowStatusSchema.create.parse(request.body);

    const team = await db.team.findFirst({
      where: { id: body.teamId, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    const status = await db.workflowStatus.create({
      data: body,
    });

    return { status };
  });

  fastify.patch('/workflow-statuses/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = workflowStatusSchema.update.parse(request.body);

    const status = await db.workflowStatus.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!status) {
      throw new Error('Status not found');
    }

    const updated = await db.workflowStatus.update({
      where: { id },
      data: body,
    });

    return { status: updated };
  });

  fastify.delete('/workflow-statuses/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const status = await db.workflowStatus.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!status) {
      throw new Error('Status not found');
    }

    await db.workflowStatus.delete({ where: { id } });

    return { success: true };
  });
}
