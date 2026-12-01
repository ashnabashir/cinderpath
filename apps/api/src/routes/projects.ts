import { type FastifyInstance } from 'fastify';
import { projectSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function projectRoutes(fastify: FastifyInstance) {
  fastify.get('/projects', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { teamId } = request.query as { teamId?: string };

    const projects = await db.project.findMany({
      where: {
        team: { workspaceId },
        ...(teamId && { teamId }),
      },
      include: {
        team: { select: { id: true, name: true, key: true } },
        _count: { select: { issues: true } },
      },
    });

    return { projects };
  });

  fastify.post('/projects', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const body = projectSchema.create.parse(request.body);

    const team = await db.team.findFirst({
      where: { id: body.teamId, workspaceId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    const project = await db.project.create({
      data: body,
    });

    return { project };
  });

  fastify.get('/projects/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const project = await db.project.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
      include: {
        team: { select: { id: true, name: true, key: true } },
      },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    return { project };
  });

  fastify.patch('/projects/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = projectSchema.update.parse(request.body);

    const project = await db.project.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    const updated = await db.project.update({
      where: { id },
      data: body,
    });

    return { project: updated };
  });

  fastify.delete('/projects/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const project = await db.project.findFirst({
      where: {
        id,
        team: { workspaceId },
      },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    await db.project.delete({ where: { id } });

    return { success: true };
  });
}
