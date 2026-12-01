import { db } from './db';

export interface Integration {
  id: string;
  workspaceId: string;
  type: 'GITHUB' | 'SLACK' | 'JIRA' | 'LINEAR' | 'GITLAB' | 'BITBUCKET';
  name: string;
  config: Record<string, unknown>;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookEvent {
  id: string;
  integrationId: string;
  eventType: string;
  payload: Record<string, unknown>;
  processedAt?: Date;
  error?: string;
  createdAt: Date;
}

export async function createIntegration(data: {
  workspaceId: string;
  type: Integration['type'];
  name: string;
  config: Record<string, unknown>;
}): Promise<Integration> {
  const integration = await db.integration.create({
    data: {
      ...data,
      enabled: true,
      config: data.config as any,
    },
  });

  return integration;
}

export async function getIntegrations(workspaceId: string): Promise<Integration[]> {
  return await db.integration.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateIntegration(
  integrationId: string,
  data: {
    name?: string;
    config?: Record<string, unknown>;
    enabled?: boolean;
  }
): Promise<Integration> {
  return await db.integration.update({
    where: { id: integrationId },
    data: {
      ...data,
      config: data.config as any,
    },
  });
}

export async function deleteIntegration(integrationId: string): Promise<void> {
  await db.webhookEvent.deleteMany({
    where: { integrationId },
  });

  await db.integration.delete({
    where: { id: integrationId },
  });
}

export async function handleGitHubWebhook(
  integrationId: string,
  eventType: string,
  payload: Record<string, unknown>
): Promise<void> {
  const event = await db.webhookEvent.create({
    data: {
      integrationId,
      eventType,
      payload: payload as any,
    },
  });

  try {
    await processGitHubEvent(integrationId, eventType, payload);

    await db.webhookEvent.update({
      where: { id: event.id },
      data: { processedAt: new Date() },
    });
  } catch (error) {
    console.error('GitHub webhook processing failed:', error);
    await db.webhookEvent.update({
      where: { id: event.id },
      data: {
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    });
  }
}

async function processGitHubEvent(
  integrationId: string,
  eventType: string,
  payload: Record<string, unknown>
): Promise<void> {
  const integration = await db.integration.findUnique({
    where: { id: integrationId },
  });

  if (!integration || !integration.enabled) {
    return;
  }

  switch (eventType) {
    case 'issues':
      await handleGitHubIssueEvent(integration, payload);
      break;
    case 'pull_request':
      await handleGitHubPREvent(integration, payload);
      break;
    case 'push':
      await handleGitHubPushEvent(integration, payload);
      break;
    default:
      console.log(`Unhandled GitHub event type: ${eventType}`);
  }
}

async function handleGitHubIssueEvent(
  integration: Integration,
  payload: Record<string, unknown>
): Promise<void> {
  const action = payload.action as string;
  const issue = payload.issue as any;

  if (action === 'opened') {
    console.log(`GitHub issue opened: ${issue.title}`);
  } else if (action === 'closed') {
    console.log(`GitHub issue closed: ${issue.title}`);
  }
}

async function handleGitHubPREvent(
  integration: Integration,
  payload: Record<string, unknown>
): Promise<void> {
  const action = payload.action as string;
  const pr = payload.pull_request as any;

  if (action === 'opened') {
    console.log(`GitHub PR opened: ${pr.title}`);
  } else if (action === 'merged') {
    console.log(`GitHub PR merged: ${pr.title}`);
  }
}

async function handleGitHubPushEvent(
  integration: Integration,
  payload: Record<string, unknown>
): Promise<void> {
  const commits = payload.commits as any[];
  console.log(`GitHub push: ${commits.length} commits`);
}

export async function syncGitHubIssues(integrationId: string): Promise<number> {
  const integration = await db.integration.findUnique({
    where: { id: integrationId },
  });

  if (!integration || integration.type !== 'GITHUB') {
    throw new Error('Invalid GitHub integration');
  }

  const config = integration.config as { repoOwner: string; repoName: string; token: string };

  console.log(`Syncing GitHub issues for ${config.repoOwner}/${config.repoName}`);

  return 0;
}

export async function getWebhookEvents(
  integrationId: string,
  limit: number = 50
): Promise<WebhookEvent[]> {
  return await db.webhookEvent.findMany({
    where: { integrationId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}
