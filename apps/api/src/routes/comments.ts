import { type FastifyInstance } from 'fastify';
import { commentSchema, reactionSchema } from '@cinderpath/validation';
import { db } from '../lib/db.js';
import { requireWorkspace } from '../lib/auth.js';
import { broadcastToWorkspace } from '../lib/websocket.js';

export async function commentRoutes(fastify: FastifyInstance) {
  fastify.post('/issues/:issueId/comments', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { issueId } = request.params as { issueId: string };
    const body = commentSchema.create.parse(request.body);

    const issue = await db.issue.findFirst({
      where: {
        id: issueId,
        team: { workspaceId },
      },
      include: {
        assignee: true,
      },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    const comment = await db.comment.create({
      data: {
        issueId,
        userId,
        content: body.content,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
    });

    await db.activityEvent.create({
      data: {
        workspaceId,
        actorId: userId,
        issueId,
        eventType: 'comment_created',
        metadata: { commentId: comment.id },
      },
    });

    const mentionedUserIds = extractMentions(body.content);
    for (const mentionedUserId of mentionedUserIds) {
      if (mentionedUserId !== userId) {
        await db.notification.create({
          data: {
            userId: mentionedUserId,
            issueId,
            eventType: 'comment_mentioned',
            metadata: { commentId: comment.id, mentionedBy: userId },
          },
        });
      }
    }

    broadcastToWorkspace(workspaceId, 'comment:created', comment);

    return { comment };
  });

  fastify.patch('/comments/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = commentSchema.update.parse(request.body);

    const comment = await db.comment.findFirst({
      where: {
        id,
        issue: { team: { workspaceId } },
      },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new Error('Not authorized to edit this comment');
    }

    const updated = await db.comment.update({
      where: { id },
      data: body,
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
    });

    broadcastToWorkspace(workspaceId, 'comment:updated', updated);

    return { comment: updated };
  });

  fastify.delete('/comments/:id', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };

    const comment = await db.comment.findFirst({
      where: {
        id,
        issue: { team: { workspaceId } },
      },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new Error('Not authorized to delete this comment');
    }

    await db.comment.delete({ where: { id } });

    broadcastToWorkspace(workspaceId, 'comment:deleted', { id });

    return { success: true };
  });

  fastify.post('/comments/:id/reactions', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id } = request.params as { id: string };
    const body = reactionSchema.create.parse(request.body);

    const comment = await db.comment.findFirst({
      where: {
        id,
        issue: { team: { workspaceId } },
      },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    const reaction = await db.reaction.upsert({
      where: {
        commentId_userId_emoji: {
          commentId: id,
          userId,
          emoji: body.emoji,
        },
      },
      create: {
        commentId: id,
        userId,
        emoji: body.emoji,
      },
      update: {},
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
    });

    broadcastToWorkspace(workspaceId, 'reaction:added', reaction);

    return { reaction };
  });

  fastify.delete('/comments/:id/reactions/:emoji', async (request) => {
    const { workspaceId, userId } = requireWorkspace(request);
    const { id, emoji } = request.params as { id: string; emoji: string };

    const comment = await db.comment.findFirst({
      where: {
        id,
        issue: { team: { workspaceId } },
      },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    await db.reaction.deleteMany({
      where: {
        commentId: id,
        userId,
        emoji: decodeURIComponent(emoji),
      },
    });

    broadcastToWorkspace(workspaceId, 'reaction:removed', {
      commentId: id,
      userId,
      emoji: decodeURIComponent(emoji),
    });

    return { success: true };
  });
}

function extractMentions(content: string): string[] {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const mentions: string[] = [];
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push(match[2]);
  }

  return mentions;
}
