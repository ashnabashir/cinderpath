import { type FastifyInstance } from 'fastify';
import { workspaceSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireAuth } from '../lib/auth.js';

export async function workspaceRoutes(fastify: FastifyInstance) {
  fastify.get('/workspaces', async (request) => {
    const { userId } = requireAuth(request);

    const memberships = await db.workspaceMembership.findMany({
      where: { userId },
      include: { workspace: true },
    });

    return {
      workspaces: memberships.map((m: { workspace: unknown }) => m.workspace),
    };
  });

  fastify.post('/workspaces', async (request) => {
    const { userId } = requireAuth(request);
    const body = workspaceSchema.create.parse(request.body);

    const workspace = await db.workspace.create({
      data: {
        name: body.name,
        slug: body.slug,
        memberships: {
          create: {
            userId,
            role: 'owner',
          },
        },
      },
    });

    return { workspace };
  });

  fastify.get('/workspaces/:id', async (request) => {
    const { userId } = requireAuth(request);
    const { id } = request.params as { id: string };

    const membership = await db.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: { workspaceId: id, userId },
      },
      include: { workspace: true },
    });

    if (!membership) {
      throw new Error('Workspace not found');
    }

    return { workspace: membership.workspace };
  });

  fastify.patch('/workspaces/:id', async (request) => {
    const { userId } = requireAuth(request);
    const { id } = request.params as { id: string };
    const body = workspaceSchema.update.parse(request.body);

    const membership = await db.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: { workspaceId: id, userId },
      },
    });

    if (!membership || membership.role === 'member') {
      throw new Error('Insufficient permissions');
    }

    const workspace = await db.workspace.update({
      where: { id },
      data: body,
    });

    return { workspace };
  });

  fastify.get('/workspaces/:id/members', async (request) => {
    const { userId } = requireAuth(request);
    const { id } = request.params as { id: string };

    const membership = await db.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: { workspaceId: id, userId },
      },
    });

    if (!membership) {
      throw new Error('Workspace not found');
    }

    const members = await db.workspaceMembership.findMany({
      where: { workspaceId: id },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
    });

    return { members };
  });
}
