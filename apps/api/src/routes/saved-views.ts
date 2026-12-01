import { type FastifyInstance } from 'fastify';
import { savedViewSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function savedViewRoutes(fastify: FastifyInstance) {
  fastify.get('/saved-views', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);

    const views = await db.savedView.findMany({
      where: {
        workspaceId,
        OR: [{ creatorId: userId }, { isShared: true }],
      },
      include: {
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { views };
  });

  fastify.post('/saved-views', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const body = savedViewSchema.create.parse(request.body);

    const view = await db.savedView.create({
      data: {
        workspaceId,
        creatorId: userId,
        name: body.name,
        filters: body.filters,
        isShared: body.isShared ?? false,
      },
    });

    return { view };
  });

  fastify.get('/saved-views/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const view = await db.savedView.findFirst({
      where: {
        id,
        workspaceId,
        OR: [{ creatorId: userId }, { isShared: true }],
      },
    });

    if (!view) {
      throw new Error('View not found');
    }

    return { view };
  });

  fastify.patch('/saved-views/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = savedViewSchema.update.parse(request.body);

    const view = await db.savedView.findFirst({
      where: {
        id,
        workspaceId,
        creatorId: userId,
      },
    });

    if (!view) {
      throw new Error('View not found or not authorized');
    }

    const updated = await db.savedView.update({
      where: { id },
      data: body,
    });

    return { view: updated };
  });

  fastify.delete('/saved-views/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const view = await db.savedView.findFirst({
      where: {
        id,
        workspaceId,
        creatorId: userId,
      },
    });

    if (!view) {
      throw new Error('View not found or not authorized');
    }

    await db.savedView.delete({ where: { id } });

    return { success: true };
  });
}
