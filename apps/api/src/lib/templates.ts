import { db } from './db.js';
import type { IssuePriority } from '@cinderpath/domain';

export interface IssueTemplate {
  id: string;
  name: string;
  description: string | null;
  teamId: string;
  title: string;
  content: string | null;
  priority: IssuePriority;
  estimate: number | null;
  labels: string[];
  createdBy: string;
  createdAt: Date;
}

export async function createIssueTemplate(params: {
  name: string;
  description: string | null;
  teamId: string;
  title: string;
  content: string | null;
  priority: IssuePriority;
  estimate: number | null;
  labels: string[];
  createdBy: string;
}): Promise<IssueTemplate> {
  const template = await db.$queryRaw<IssueTemplate[]>`
    INSERT INTO issue_templates (name, description, team_id, title, content, priority, estimate, labels, created_by)
    VALUES (${params.name}, ${params.description}, ${params.teamId}, ${params.title}, ${params.content}, ${params.priority}, ${params.estimate}, ${JSON.stringify(params.labels)}, ${params.createdBy})
    RETURNING *
  `;

  return template[0];
}

export async function getTeamTemplates(teamId: string): Promise<IssueTemplate[]> {
  const templates = await db.$queryRaw<IssueTemplate[]>`
    SELECT * FROM issue_templates
    WHERE team_id = ${teamId}
    ORDER BY name ASC
  `;

  return templates;
}

export async function getTemplate(templateId: string): Promise<IssueTemplate | null> {
  const templates = await db.$queryRaw<IssueTemplate[]>`
    SELECT * FROM issue_templates
    WHERE id = ${templateId}
  `;

  return templates[0] || null;
}

export async function updateTemplate(
  templateId: string,
  updates: Partial<Omit<IssueTemplate, 'id' | 'teamId' | 'createdBy' | 'createdAt'>>
): Promise<void> {
  const setClauses: string[] = [];
  const values: unknown[] = [];

  if (updates.name !== undefined) {
    setClauses.push(`name = $${values.length + 1}`);
    values.push(updates.name);
  }

  if (updates.description !== undefined) {
    setClauses.push(`description = $${values.length + 1}`);
    values.push(updates.description);
  }

  if (updates.title !== undefined) {
    setClauses.push(`title = $${values.length + 1}`);
    values.push(updates.title);
  }

  if (updates.content !== undefined) {
    setClauses.push(`content = $${values.length + 1}`);
    values.push(updates.content);
  }

  if (updates.priority !== undefined) {
    setClauses.push(`priority = $${values.length + 1}`);
    values.push(updates.priority);
  }

  if (updates.estimate !== undefined) {
    setClauses.push(`estimate = $${values.length + 1}`);
    values.push(updates.estimate);
  }

  if (updates.labels !== undefined) {
    setClauses.push(`labels = $${values.length + 1}`);
    values.push(JSON.stringify(updates.labels));
  }

  if (setClauses.length === 0) {
    return;
  }

  values.push(templateId);

  await db.$executeRawUnsafe(`
    UPDATE issue_templates
    SET ${setClauses.join(', ')}, updated_at = NOW()
    WHERE id = $${values.length}
  `, ...values);
}

export async function deleteTemplate(templateId: string): Promise<void> {
  await db.$executeRaw`
    DELETE FROM issue_templates
    WHERE id = ${templateId}
  `;
}

export async function createIssueFromTemplate(
  templateId: string,
  overrides: {
    teamId?: string;
    assigneeId?: string;
    projectId?: string;
    cycleId?: string;
    creatorId: string;
  }
): Promise<string> {
  const template = await getTemplate(templateId);

  if (!template) {
    throw new Error('Template not found');
  }

  const teamId = overrides.teamId || template.teamId;

  const lastIssue = await db.issue.findFirst({
    where: { teamId },
    orderBy: { number: 'desc' },
    select: { number: true },
  });

  const number = (lastIssue?.number || 0) + 1;

  const defaultStatus = await db.workflowStatus.findFirst({
    where: { teamId, type: 'backlog' },
  });

  if (!defaultStatus) {
    throw new Error('No default status found');
  }

  const issue = await db.issue.create({
    data: {
      teamId,
      number,
      title: template.title,
      description: template.content,
      statusId: defaultStatus.id,
      assigneeId: overrides.assigneeId,
      creatorId: overrides.creatorId,
      projectId: overrides.projectId,
      cycleId: overrides.cycleId,
      priority: template.priority,
      estimate: template.estimate,
    },
  });

  if (template.labels.length > 0) {
    const labels = await db.label.findMany({
      where: {
        id: { in: template.labels },
      },
    });

    for (const label of labels) {
      await db.issueLabel.create({
        data: {
          issueId: issue.id,
          labelId: label.id,
        },
      });
    }
  }

  return issue.id;
}
