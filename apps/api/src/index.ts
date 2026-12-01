import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import session from '@fastify/session';
import websocket from '@fastify/websocket';
import { authRoutes } from './routes/auth.js';
import { workspaceRoutes } from './routes/workspaces.js';
import { teamRoutes } from './routes/teams.js';
import { projectRoutes } from './routes/projects.js';
import { cycleRoutes } from './routes/cycles.js';
import { workflowStatusRoutes } from './routes/workflow-statuses.js';
import { issueRoutes } from './routes/issues.js';
import { commentRoutes } from './routes/comments.js';
import { labelRoutes } from './routes/labels.js';
import { notificationRoutes } from './routes/notifications.js';
import { savedViewRoutes } from './routes/saved-views.js';
import { activityRoutes } from './routes/activity.js';
import { searchRoutes } from './routes/search.js';
import { metricsRoutes } from './routes/metrics.js';
import { setupWebSocket } from './lib/websocket.js';

declare module 'fastify' {
  interface Session {
    userId?: string;
    workspaceId?: string;
  }
}

const fastify = Fastify({
  logger: true,
});

await fastify.register(cors, {
  origin: process.env.VITE_API_URL?.replace(/:\d+$/, ':5173') || 'http://localhost:5173',
  credentials: true,
});

await fastify.register(cookie);

await fastify.register(session, {
  secret: process.env.SESSION_SECRET || 'cinderpath-secret-change-in-production',
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
  saveUninitialized: false,
});

await fastify.register(websocket);
setupWebSocket(fastify);

await fastify.register(authRoutes);
await fastify.register(workspaceRoutes);
await fastify.register(teamRoutes);
await fastify.register(projectRoutes);
await fastify.register(cycleRoutes);
await fastify.register(workflowStatusRoutes);
await fastify.register(issueRoutes);
await fastify.register(commentRoutes);
await fastify.register(labelRoutes);
await fastify.register(notificationRoutes);
await fastify.register(savedViewRoutes);
await fastify.register(activityRoutes);
await fastify.register(searchRoutes);
await fastify.register(metricsRoutes);

fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  reply.code(error.statusCode || 500).send({
    error: error.message || 'Internal server error',
  });
});

const port = Number(process.env.API_PORT) || 3001;
const host = process.env.API_HOST || '0.0.0.0';

await fastify.listen({ port, host });

console.log(`🔥 Cinderpath API running on http://${host}:${port}`);
