import { type FastifyInstance } from 'fastify';
import { requireWorkspace } from '../lib/auth.js';
import {
  getTeamMetrics,
  getCycleMetrics,
  getProjectMetrics,
  getWorkspaceMetrics,
} from '../lib/metrics.js';

export async function metricsRoutes(fastify: FastifyInstance) {
  fastify.get('/metrics/workspace', async (request) => {
    const { workspaceId } = requireWorkspace(request);

    const metrics = await getWorkspaceMetrics(workspaceId);

    return { metrics };
  });

  fastify.get('/metrics/teams/:teamId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { teamId } = request.params as { teamId: string };

    const metrics = await getTeamMetrics(teamId, workspaceId);

    return { metrics };
  });

  fastify.get('/metrics/projects/:projectId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { projectId } = request.params as { projectId: string };

    const metrics = await getProjectMetrics(projectId, workspaceId);

    return { metrics };
  });

  fastify.get('/metrics/cycles/:cycleId', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { cycleId } = request.params as { cycleId: string };

    const metrics = await getCycleMetrics(cycleId, workspaceId);

    return { metrics };
  });
}
