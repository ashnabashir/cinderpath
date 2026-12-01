import { type FastifyInstance } from 'fastify';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';
import { getIssueActivity, getWorkspaceActivity, getTeamActivity } from '../lib/activity.js';

export async function activityRoutes(fastify: FastifyInstance) {
  fastify.get('/activity', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { limit, offset } = request.query as { limit?: number; offset?: number };

    const events = await getWorkspaceActivity(
      workspaceId,
      limit ? Number(limit) : 100,
      offset ? Number(offset) : 0
    );

    return { events };
  });

  fastify.get('/activity/issues/:issueId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { issueId } = request.params as { issueId: string };
    const { limit } = request.query as { limit?: number };

    const events = await getIssueActivity(
      issueId,
      workspaceId,
      limit ? Number(limit) : 50
    );

    return { events };
  });

  fastify.get('/activity/teams/:teamId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { teamId } = request.params as { teamId: string };
    const { limit } = request.query as { limit?: number };

    const events = await getTeamActivity(
      teamId,
      workspaceId,
      limit ? Number(limit) : 100
    );

    return { events };
  });
}
