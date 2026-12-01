import { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireWorkspace } from '../lib/auth.js';
import { searchIssues, globalSearch, searchUsers, searchTeams, searchProjects } from '../lib/search.js';

const searchIssuesSchema = z.object({
  query: z.string().optional(),
  teamId: z.string().uuid().optional(),
  statusId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  cycleId: z.string().uuid().optional(),
  priority: z.number().int().min(0).max(4).optional(),
  labelIds: z.array(z.string().uuid()).optional(),
  createdBy: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

export async function searchRoutes(fastify: FastifyInstance) {
  fastify.get('/search/issues', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const params = searchIssuesSchema.parse(request.query);

    const result = await searchIssues({
      workspaceId,
      ...params,
      query: params.query || '',
    });

    return result;
  });

  fastify.get('/search/global', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { q, limit } = request.query as { q: string; limit?: number };

    if (!q || q.trim().length === 0) {
      return {
        issues: [],
        users: [],
        teams: [],
        projects: [],
      };
    }

    const result = await globalSearch(
      workspaceId,
      q,
      limit ? Number(limit) : 5
    );

    return result;
  });

  fastify.get('/search/users', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { q, limit } = request.query as { q: string; limit?: number };

    const users = await searchUsers(
      workspaceId,
      q || '',
      limit ? Number(limit) : 10
    );

    return { users };
  });

  fastify.get('/search/teams', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { q, limit } = request.query as { q: string; limit?: number };

    const teams = await searchTeams(
      workspaceId,
      q || '',
      limit ? Number(limit) : 10
    );

    return { teams };
  });

  fastify.get('/search/projects', async (request) => {
    const { workspaceId } = requireWorkspace(request);
    const { q, teamId, limit } = request.query as {
      q: string;
      teamId?: string;
      limit?: number;
    };

    const projects = await searchProjects(
      workspaceId,
      q || '',
      teamId,
      limit ? Number(limit) : 10
    );

    return { projects };
  });
}
