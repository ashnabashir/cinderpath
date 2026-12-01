import { FastifyInstance } from 'fastify';
import { requireAuth } from '../lib/auth';
import {
  calculateTeamVelocity,
  generateBurndownChart,
  calculateWorkloadDistribution,
  getIssueCreationTrend,
  getIssueCompletionTrend,
  calculateCycleTime,
  getTopContributors,
  getIssuesByPriority,
  getIssuesByStatus,
  calculateTeamHealth,
} from '../lib/analytics';

export async function analyticsRoutes(app: FastifyInstance) {
  app.get(
    '/analytics/velocity/:teamId/:cycleId',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { teamId, cycleId } = request.params as { teamId: string; cycleId: string };

      const velocity = await calculateTeamVelocity(teamId, cycleId);

      if (!velocity) {
        return reply.status(404).send({ error: 'Cycle not found' });
      }

      return reply.send(velocity);
    }
  );

  app.get(
    '/analytics/burndown/:cycleId',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { cycleId } = request.params as { cycleId: string };

      const burndown = await generateBurndownChart(cycleId);

      if (!burndown) {
        return reply.status(404).send({ error: 'Cycle not found' });
      }

      return reply.send(burndown);
    }
  );

  app.get(
    '/analytics/workload/:teamId',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { teamId } = request.params as { teamId: string };
      const { cycleId } = request.query as { cycleId?: string };

      const workload = await calculateWorkloadDistribution(teamId, cycleId);

      return reply.send(workload);
    }
  );

  app.get(
    '/analytics/trends/creation',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, days } = request.query as { workspaceId: string; days?: string };

      const trend = await getIssueCreationTrend(
        workspaceId,
        days ? parseInt(days) : 30
      );

      return reply.send(trend);
    }
  );

  app.get(
    '/analytics/trends/completion',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, days } = request.query as { workspaceId: string; days?: string };

      const trend = await getIssueCompletionTrend(
        workspaceId,
        days ? parseInt(days) : 30
      );

      return reply.send(trend);
    }
  );

  app.get(
    '/analytics/cycle-time',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, teamId, days } = request.query as {
        workspaceId: string;
        teamId?: string;
        days?: string;
      };

      const cycleTime = await calculateCycleTime(
        workspaceId,
        teamId,
        days ? parseInt(days) : 30
      );

      return reply.send(cycleTime);
    }
  );

  app.get(
    '/analytics/contributors',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, limit } = request.query as { workspaceId: string; limit?: string };

      const contributors = await getTopContributors(
        workspaceId,
        limit ? parseInt(limit) : 10
      );

      return reply.send(contributors);
    }
  );

  app.get(
    '/analytics/distribution/priority',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, teamId } = request.query as { workspaceId: string; teamId?: string };

      const distribution = await getIssuesByPriority(workspaceId, teamId);

      return reply.send(distribution);
    }
  );

  app.get(
    '/analytics/distribution/status',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, teamId } = request.query as { workspaceId: string; teamId?: string };

      const distribution = await getIssuesByStatus(workspaceId, teamId);

      return reply.send(distribution);
    }
  );

  app.get(
    '/analytics/team-health/:teamId',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { teamId } = request.params as { teamId: string };

      const health = await calculateTeamHealth(teamId);

      return reply.send(health);
    }
  );

  app.get(
    '/analytics/dashboard',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { workspaceId, teamId } = request.query as { workspaceId: string; teamId?: string };

      const [
        creationTrend,
        completionTrend,
        cycleTime,
        contributors,
        priorityDistribution,
        statusDistribution,
      ] = await Promise.all([
        getIssueCreationTrend(workspaceId, 30),
        getIssueCompletionTrend(workspaceId, 30),
        calculateCycleTime(workspaceId, teamId, 30),
        getTopContributors(workspaceId, 5),
        getIssuesByPriority(workspaceId, teamId),
        getIssuesByStatus(workspaceId, teamId),
      ]);

      return reply.send({
        trends: {
          creation: creationTrend,
          completion: completionTrend,
        },
        cycleTime,
        contributors,
        distribution: {
          priority: priorityDistribution,
          status: statusDistribution,
        },
      });
    }
  );

  app.get(
    '/analytics/summary/:teamId',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { teamId } = request.params as { teamId: string };
      const { cycleId } = request.query as { cycleId?: string };

      const team = await app.db.team.findUnique({
        where: { id: teamId },
        include: {
          workspace: { select: { id: true } },
        },
      });

      if (!team) {
        return reply.status(404).send({ error: 'Team not found' });
      }

      let velocity = null;
      let burndown = null;

      if (cycleId) {
        [velocity, burndown] = await Promise.all([
          calculateTeamVelocity(teamId, cycleId),
          generateBurndownChart(cycleId),
        ]);
      }

      const [workload, health, cycleTime] = await Promise.all([
        calculateWorkloadDistribution(teamId, cycleId),
        calculateTeamHealth(teamId),
        calculateCycleTime(team.workspace.id, teamId, 30),
      ]);

      return reply.send({
        velocity,
        burndown,
        workload,
        health,
        cycleTime,
      });
    }
  );
}
