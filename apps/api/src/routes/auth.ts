import { type FastifyInstance } from 'fastify';
import { authSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { hashPassword, verifyPassword } from '../lib/auth.js';

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/auth/register', async (request, reply) => {
    const body = authSchema.register.parse(request.body);

    const existing = await db.user.findUnique({
      where: { email: body.email },
    });

    if (existing) {
      return reply.code(400).send({ error: 'Email already registered' });
    }

    const passwordHash = await hashPassword(body.password);

    const user = await db.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash,
      },
    });

    request.session.userId = user.id;

    return { user: { id: user.id, email: user.email, name: user.name } };
  });

  fastify.post('/auth/login', async (request, reply) => {
    const body = authSchema.login.parse(request.body);

    const user = await db.user.findUnique({
      where: { email: body.email },
    });

    if (!user || !(await verifyPassword(user.passwordHash, body.password))) {
      return reply.code(401).send({ error: 'Invalid credentials' });
    }

    request.session.userId = user.id;

    return { user: { id: user.id, email: user.email, name: user.name } };
  });

  fastify.post('/auth/logout', async (request, reply) => {
    await request.session.destroy();
    return { success: true };
  });

  fastify.get('/auth/me', async (request, reply) => {
    if (!request.session.userId) {
      return reply.code(401).send({ error: 'Not authenticated' });
    }

    const user = await db.user.findUnique({
      where: { id: request.session.userId },
      select: { id: true, email: true, name: true, avatar: true },
    });

    if (!user) {
      return reply.code(404).send({ error: 'User not found' });
    }

    return {
      user,
      workspaceId: request.session.workspaceId || null,
    };
  });

  fastify.post('/auth/workspace', async (request, reply) => {
    if (!request.session.userId) {
      return reply.code(401).send({ error: 'Not authenticated' });
    }

    const { workspaceId } = request.body as { workspaceId: string };

    const membership = await db.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: request.session.userId,
        },
      },
    });

    if (!membership) {
      return reply.code(403).send({ error: 'Not a member of this workspace' });
    }

    request.session.workspaceId = workspaceId;

    return { success: true };
  });
}
