import { type FastifyInstance } from 'fastify';
import { labelSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';

export async function labelRoutes(fastify: FastifyInstance) {
  fastify.get('/labels', async (request) => {
    const { workspaceId } = requireWorkspace(request);

    const labels = await db.label.findMany({
      where: { workspaceId },
      orderBy: { name: 'asc' },
    });

    return { labels };
  });

  fastify.post('/labels', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const body = labelSchema.create.parse(request.body);

    const label = await db.label.create({
      data: {
        workspaceId,
        name: body.name,
        color: body.color,
      },
    });

    return { label };
  });

  fastify.patch('/labels/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = labelSchema.update.parse(request.body);

    const label = await db.label.findFirst({
      where: { id, workspaceId },
    });

    if (!label) {
      throw new Error('Label not found');
    }

    const updated = await db.label.update({
      where: { id },
      data: body,
    });

    return { label: updated };
  });

  fastify.delete('/labels/:id', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const label = await db.label.findFirst({
      where: { id, workspaceId },
    });

    if (!label) {
      throw new Error('Label not found');
    }

    await db.label.delete({ where: { id } });

    return { success: true };
  });

  fastify.post('/issues/:issueId/labels', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { issueId } = request.params as { issueId: string };
    const body = labelSchema.addToIssue.parse(request.body);

    const issue = await db.issue.findFirst({
      where: {
        id: issueId,
        team: { workspaceId },
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    const label = await db.label.findFirst({
      where: { id: body.labelId, workspaceId },
    });

    if (!label) {
      throw new Error('Label not found');
    }

    const issueLabel = await db.issueLabel.create({
      data: {
        issueId,
        labelId: body.labelId,
      },
      include: { label: true },
    });

    return { issueLabel };
  });

  fastify.delete('/issues/:issueId/labels/:labelId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { issueId, labelId } = request.params as {
      issueId: string;
      labelId: string;
    };

    const issue = await db.issue.findFirst({
      where: {
        id: issueId,
        team: { workspaceId },
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    await db.issueLabel.delete({
      where: {
        issueId_labelId: { issueId, labelId },
      },
    });

    return { success: true };
  });
}
