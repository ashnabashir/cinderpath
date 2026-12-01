import { type FastifyInstance } from 'fastify';
import { db } from '../lib/db.js';
import { requireAuth } from '../lib/auth.js';

export async function notificationRoutes(fastify: FastifyInstance) {
  fastify.get('/notifications', async (request) => {
    const { userId } = requireAuth(request);

    const notifications = await db.notification.findMany({
      where: { userId },
      include: {
        issue: {
          select: {
            id: true,
            title: true,
            number: true,
            team: { select: { key: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return { notifications };
  });

  fastify.post('/notifications/:id/read', async (request) => {
    const { userId } = requireAuth(request);
    const { id } = request.params as { id: string };

    const notification = await db.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    const updated = await db.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });

    return { notification: updated };
  });

  fastify.post('/notifications/read-all', async (request) => {
    const { userId } = requireAuth(request);

    await db.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });

    return { success: true };
  });
}
