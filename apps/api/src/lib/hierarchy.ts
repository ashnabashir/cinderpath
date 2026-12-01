import { db } from './db.js';

export interface IssueHierarchy {
  parentId: string | null;
  children: Array<{
    id: string;
    title: string;
    number: number;
    statusId: string;
    estimate: number | null;
  }>;
}

export async function setParentIssue(
  issueId: string,
  parentId: string | null
): Promise<void> {
  if (parentId) {
    if (issueId === parentId) {
      throw new Error('Cannot set issue as its own parent');
    }

    const wouldCreateCycle = await detectHierarchyCycle(issueId, parentId);
    if (wouldCreateCycle) {
      throw new Error('This would create a circular hierarchy');
    }

    const issue = await db.issue.findUnique({
      where: { id: issueId },
      select: { teamId: true },
    });

    const parent = await db.issue.findUnique({
      where: { id: parentId },
      select: { teamId: true },
    });

    if (!issue || !parent) {
      throw new Error('Issue or parent not found');
    }

    if (issue.teamId !== parent.teamId) {
      throw new Error('Parent and child must be in the same team');
    }
  }

  await db.issue.update({
    where: { id: issueId },
    data: { parentId },
  });

  if (parentId) {
    await updateParentRollups(parentId);
  }
}

async function detectHierarchyCycle(childId: string, parentId: string): Promise<boolean> {
  let currentId: string | null = parentId;
  const visited = new Set<string>();

  while (currentId) {
    if (currentId === childId) {
      return true;
    }

    if (visited.has(currentId)) {
      return false;
    }

    visited.add(currentId);

    const parent = await db.issue.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });

    currentId = parent?.parentId || null;
  }

  return false;
}

export async function updateParentRollups(parentId: string): Promise<void> {
  const children = await db.issue.findMany({
    where: { parentId },
    select: {
      estimate: true,
      status: {
        select: { type: true },
      },
    },
  });

  const totalEstimate = children.reduce((sum, child) => sum + (child.estimate || 0), 0);

  const completedEstimate = children
    .filter((c) => c.status.type === 'completed')
    .reduce((sum, child) => sum + (child.estimate || 0), 0);

  const allCompleted = children.length > 0 && children.every((c) => c.status.type === 'completed');

  if (allCompleted) {
    const completedStatus = await db.workflowStatus.findFirst({
      where: {
        teamId: (await db.issue.findUnique({ where: { id: parentId }, select: { teamId: true } }))?.teamId,
        type: 'completed',
      },
    });

    if (completedStatus) {
      await db.issue.update({
        where: { id: parentId },
        data: {
          statusId: completedStatus.id,
          estimate: totalEstimate > 0 ? totalEstimate : undefined,
        },
      });
    }
  } else {
    await db.issue.update({
      where: { id: parentId },
      data: {
        estimate: totalEstimate > 0 ? totalEstimate : undefined,
      },
    });
  }
}

export async function getIssueHierarchy(issueId: string): Promise<IssueHierarchy> {
  const issue = await db.issue.findUnique({
    where: { id: issueId },
    select: { parentId: true },
  });

  const children = await db.issue.findMany({
    where: { parentId: issueId },
    select: {
      id: true,
      title: true,
      number: true,
      statusId: true,
      estimate: true,
    },
    orderBy: { number: 'asc' },
  });

  return {
    parentId: issue?.parentId || null,
    children,
  };
}

export async function getSubtreeEstimate(issueId: string): Promise<number> {
  async function sumEstimates(id: string): Promise<number> {
    const issue = await db.issue.findUnique({
      where: { id },
      select: { estimate: true },
    });

    const children = await db.issue.findMany({
      where: { parentId: id },
      select: { id: true },
    });

    let total = issue?.estimate || 0;

    for (const child of children) {
      total += await sumEstimates(child.id);
    }

    return total;
  }

  return sumEstimates(issueId);
}

export async function getIssueDepth(issueId: string): Promise<number> {
  let depth = 0;
  let currentId: string | null = issueId;

  while (currentId) {
    const issue = await db.issue.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });

    if (!issue?.parentId) {
      break;
    }

    depth++;
    currentId = issue.parentId;

    if (depth > 10) {
      break;
    }
  }

  return depth;
}
