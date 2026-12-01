import { db } from './db';
import { createActivityEvent } from './activity';
import { createNotification } from './notifications';

/**
 * Webhook delivery and retry system
 * Handles outgoing webhooks to external services with retry logic
 */

export interface WebhookEndpoint {
  id: string;
  workspaceId: string;
  url: string;
  events: string[];
  secret: string;
  enabled: boolean;
  failureCount: number;
  lastSuccess?: Date;
  lastFailure?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  event: string;
  payload: Record<string, unknown>;
  response?: {
    status: number;
    body: string;
    headers: Record<string, string>;
  };
  success: boolean;
  attempts: number;
  nextRetryAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
}

export interface WebhookEvent {
  event: string;
  workspaceId: string;
  data: Record<string, unknown>;
  timestamp: Date;
}

const MAX_RETRY_ATTEMPTS = 5;
const RETRY_DELAYS = [60, 300, 900, 3600, 7200]; // seconds

/**
 * Register a new webhook endpoint
 */
export async function createWebhookEndpoint(data: {
  workspaceId: string;
  url: string;
  events: string[];
  secret?: string;
}): Promise<WebhookEndpoint> {
  const secret = data.secret || generateWebhookSecret();

  const endpoint = await db.webhookEndpoint.create({
    data: {
      workspaceId: data.workspaceId,
      url: data.url,
      events: data.events,
      secret,
      enabled: true,
      failureCount: 0,
    },
  });

  return endpoint;
}

/**
 * Generate a secure webhook secret
 */
function generateWebhookSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let secret = '';
  for (let i = 0; i < 32; i++) {
    secret += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return secret;
}

/**
 * Get all webhook endpoints for a workspace
 */
export async function getWebhookEndpoints(workspaceId: string): Promise<WebhookEndpoint[]> {
  return await db.webhookEndpoint.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Update webhook endpoint configuration
 */
export async function updateWebhookEndpoint(
  endpointId: string,
  data: {
    url?: string;
    events?: string[];
    enabled?: boolean;
  }
): Promise<WebhookEndpoint> {
  return await db.webhookEndpoint.update({
    where: { id: endpointId },
    data,
  });
}

/**
 * Delete a webhook endpoint
 */
export async function deleteWebhookEndpoint(endpointId: string): Promise<void> {
  await db.webhookDelivery.deleteMany({
    where: { endpointId },
  });

  await db.webhookEndpoint.delete({
    where: { id: endpointId },
  });
}

/**
 * Trigger webhook delivery for an event
 */
export async function triggerWebhook(event: WebhookEvent): Promise<void> {
  const endpoints = await db.webhookEndpoint.findMany({
    where: {
      workspaceId: event.workspaceId,
      enabled: true,
      events: {
        has: event.event,
      },
    },
  });

  for (const endpoint of endpoints) {
    await queueWebhookDelivery(endpoint, event);
  }
}

/**
 * Queue a webhook delivery
 */
async function queueWebhookDelivery(
  endpoint: WebhookEndpoint,
  event: WebhookEvent
): Promise<WebhookDelivery> {
  const delivery = await db.webhookDelivery.create({
    data: {
      endpointId: endpoint.id,
      event: event.event,
      payload: event.data as any,
      success: false,
      attempts: 0,
    },
  });

  // Trigger immediate delivery (in production, use a queue)
  setTimeout(() => deliverWebhook(delivery.id), 0);

  return delivery;
}

/**
 * Deliver a webhook with retry logic
 */
export async function deliverWebhook(deliveryId: string): Promise<boolean> {
  const delivery = await db.webhookDelivery.findUnique({
    where: { id: deliveryId },
    include: {
      endpoint: true,
    },
  });

  if (!delivery || !delivery.endpoint.enabled) {
    return false;
  }

  const attempts = delivery.attempts + 1;

  try {
    const signature = generateWebhookSignature(
      delivery.payload,
      delivery.endpoint.secret
    );

    const response = await fetch(delivery.endpoint.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
        'X-Webhook-Event': delivery.event,
        'X-Webhook-Delivery': delivery.id,
      },
      body: JSON.stringify(delivery.payload),
    });

    const responseBody = await response.text();

    if (response.ok) {
      await db.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          success: true,
          attempts,
          deliveredAt: new Date(),
          response: {
            status: response.status,
            body: responseBody,
            headers: Object.fromEntries(response.headers.entries()),
          } as any,
        },
      });

      await db.webhookEndpoint.update({
        where: { id: delivery.endpoint.id },
        data: {
          lastSuccess: new Date(),
          failureCount: 0,
        },
      });

      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${responseBody}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    await db.webhookDelivery.update({
      where: { id: deliveryId },
      data: {
        success: false,
        attempts,
        response: {
          status: 0,
          body: errorMessage,
          headers: {},
        } as any,
      },
    });

    const failureCount = delivery.endpoint.failureCount + 1;

    await db.webhookEndpoint.update({
      where: { id: delivery.endpoint.id },
      data: {
        lastFailure: new Date(),
        failureCount,
        enabled: failureCount < 10, // Auto-disable after 10 failures
      },
    });

    // Schedule retry if not exceeded max attempts
    if (attempts < MAX_RETRY_ATTEMPTS) {
      const retryDelay = RETRY_DELAYS[attempts - 1];
      const nextRetryAt = new Date(Date.now() + retryDelay * 1000);

      await db.webhookDelivery.update({
        where: { id: deliveryId },
        data: { nextRetryAt },
      });

      // Schedule retry (in production, use a queue)
      setTimeout(() => deliverWebhook(deliveryId), retryDelay * 1000);
    }

    return false;
  }
}

/**
 * Generate HMAC signature for webhook payload
 */
function generateWebhookSignature(payload: Record<string, unknown>, secret: string): string {
  const crypto = require('crypto');
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(JSON.stringify(payload));
  return `sha256=${hmac.digest('hex')}`;
}

/**
 * Verify webhook signature
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const crypto = require('crypto');
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(payload);
  const expectedSignature = `sha256=${hmac.digest('hex')}`;
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Get webhook delivery history
 */
export async function getWebhookDeliveries(
  endpointId: string,
  limit: number = 50
): Promise<WebhookDelivery[]> {
  return await db.webhookDelivery.findMany({
    where: { endpointId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

/**
 * Retry a failed webhook delivery
 */
export async function retryWebhookDelivery(deliveryId: string): Promise<boolean> {
  const delivery = await db.webhookDelivery.findUnique({
    where: { id: deliveryId },
  });

  if (!delivery || delivery.success) {
    return false;
  }

  return await deliverWebhook(deliveryId);
}

/**
 * Process webhook events for issue changes
 */
export async function emitIssueWebhook(
  action: 'created' | 'updated' | 'deleted',
  issueId: string,
  workspaceId: string,
  userId: string
): Promise<void> {
  const issue = await db.issue.findUnique({
    where: { id: issueId },
    include: {
      status: true,
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
      labels: {
        include: {
          label: true,
        },
      },
    },
  });

  if (!issue && action !== 'deleted') {
    return;
  }

  await triggerWebhook({
    event: `issue.${action}`,
    workspaceId,
    data: {
      action,
      issue: issue ? {
        id: issue.id,
        number: issue.number,
        title: issue.title,
        description: issue.description,
        status: issue.status.name,
        priority: issue.priority,
        estimate: issue.estimate,
        assignee: issue.assignee,
        creator: issue.creator,
        project: issue.project,
        labels: issue.labels.map(il => il.label),
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
      } : { id: issueId },
      actor: { id: userId },
    },
    timestamp: new Date(),
  });
}

/**
 * Process webhook events for comment changes
 */
export async function emitCommentWebhook(
  action: 'created' | 'updated' | 'deleted',
  commentId: string,
  workspaceId: string,
  userId: string
): Promise<void> {
  const comment = await db.comment.findUnique({
    where: { id: commentId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      issue: {
        select: {
          id: true,
          number: true,
          title: true,
        },
      },
    },
  });

  if (!comment && action !== 'deleted') {
    return;
  }

  await triggerWebhook({
    event: `comment.${action}`,
    workspaceId,
    data: {
      action,
      comment: comment ? {
        id: comment.id,
        content: comment.content,
        author: comment.user,
        issue: comment.issue,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
      } : { id: commentId },
      actor: { id: userId },
    },
    timestamp: new Date(),
  });
}

/**
 * Test webhook endpoint
 */
export async function testWebhookEndpoint(endpointId: string): Promise<{
  success: boolean;
  responseTime: number;
  statusCode: number;
  error?: string;
}> {
  const endpoint = await db.webhookEndpoint.findUnique({
    where: { id: endpointId },
  });

  if (!endpoint) {
    throw new Error('Webhook endpoint not found');
  }

  const startTime = Date.now();

  try {
    const signature = generateWebhookSignature(
      { event: 'ping', timestamp: new Date() },
      endpoint.secret
    );

    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
        'X-Webhook-Event': 'ping',
      },
      body: JSON.stringify({
        event: 'ping',
        timestamp: new Date(),
      }),
    });

    const responseTime = Date.now() - startTime;

    return {
      success: response.ok,
      responseTime,
      statusCode: response.status,
    };
  } catch (error) {
    return {
      success: false,
      responseTime: Date.now() - startTime,
      statusCode: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get webhook delivery statistics
 */
export async function getWebhookStats(endpointId: string, days: number = 7): Promise<{
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  successRate: number;
  averageResponseTime: number;
  deliveriesByDay: Array<{ date: string; total: number; successful: number; failed: number }>;
}> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const deliveries = await db.webhookDelivery.findMany({
    where: {
      endpointId,
      createdAt: { gte: startDate },
    },
  });

  const totalDeliveries = deliveries.length;
  const successfulDeliveries = deliveries.filter(d => d.success).length;
  const failedDeliveries = totalDeliveries - successfulDeliveries;
  const successRate = totalDeliveries > 0 ? (successfulDeliveries / totalDeliveries) * 100 : 0;

  const deliveriesByDay: Array<{ date: string; total: number; successful: number; failed: number }> = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];

    const dayDeliveries = deliveries.filter(d => {
      const deliveryDate = d.createdAt.toISOString().split('T')[0];
      return deliveryDate === dateStr;
    });

    deliveriesByDay.push({
      date: dateStr,
      total: dayDeliveries.length,
      successful: dayDeliveries.filter(d => d.success).length,
      failed: dayDeliveries.filter(d => !d.success).length,
    });
  }

  return {
    totalDeliveries,
    successfulDeliveries,
    failedDeliveries,
    successRate: Math.round(successRate),
    averageResponseTime: 0,
    deliveriesByDay,
  };
}

/**
 * Bulk enable/disable webhook endpoints
 */
export async function bulkUpdateWebhookEndpoints(
  workspaceId: string,
  endpointIds: string[],
  enabled: boolean
): Promise<number> {
  const result = await db.webhookEndpoint.updateMany({
    where: {
      id: { in: endpointIds },
      workspaceId,
    },
    data: { enabled },
  });

  return result.count;
}

/**
 * Clean up old webhook deliveries
 */
export async function cleanupOldWebhookDeliveries(daysToKeep: number = 30): Promise<number> {
  const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);

  const result = await db.webhookDelivery.deleteMany({
    where: {
      createdAt: { lt: cutoffDate },
    },
  });

  return result.count;
}
