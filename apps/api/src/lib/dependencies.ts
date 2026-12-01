import { db } from './db.js';

export type DependencyType = 'blocks' | 'blocked_by' | 'relates_to' | 'duplicates' | 'duplicated_by';

export interface IssueDependency {
  id: string;
  sourceIssueId: string;
  targetIssueId: string;
  type: DependencyType;
  createdAt: Date;
}

export async function addIssueDependency(
  sourceIssueId: string,
  targetIssueId: string,
  type: DependencyType,
  userId: string
): Promise<void> {
  if (sourceIssueId === targetIssueId) {
    throw new Error('Cannot create dependency to itself');
  }

  if (type === 'blocks') {
    const hasCycle = await detectCycle(sourceIssueId, targetIssueId);
    if (hasCycle) {
      throw new Error('This dependency would create a cycle');
    }
  }

  await db.$executeRaw`
    INSERT INTO issue_dependencies (source_issue_id, target_issue_id, type, created_by)
    VALUES (${sourceIssueId}, ${targetIssueId}, ${type}, ${userId})
    ON CONFLICT DO NOTHING
  `;
}

export async function removeIssueDependency(
  sourceIssueId: string,
  targetIssueId: string,
  type: DependencyType
): Promise<void> {
  await db.$executeRaw`
    DELETE FROM issue_dependencies
    WHERE source_issue_id = ${sourceIssueId}
      AND target_issue_id = ${targetIssueId}
      AND type = ${type}
  `;
}

export async function getIssueDependencies(issueId: string): Promise<{
  blocks: unknown[];
  blockedBy: unknown[];
  relatesTo: unknown[];
}> {
  const [blocks, blockedBy, relatesTo] = await Promise.all([
    db.$queryRaw`
      SELECT i.*, t.key as team_key, s.name as status_name
      FROM issues i
      JOIN issue_dependencies d ON i.id = d.target_issue_id
      JOIN teams t ON i.team_id = t.id
      JOIN workflow_statuses s ON i.status_id = s.id
      WHERE d.source_issue_id = ${issueId} AND d.type = 'blocks'
    `,
    db.$queryRaw`
      SELECT i.*, t.key as team_key, s.name as status_name
      FROM issues i
      JOIN issue_dependencies d ON i.id = d.source_issue_id
      JOIN teams t ON i.team_id = t.id
      JOIN workflow_statuses s ON i.status_id = s.id
      WHERE d.target_issue_id = ${issueId} AND d.type = 'blocks'
    `,
    db.$queryRaw`
      SELECT i.*, t.key as team_key, s.name as status_name
      FROM issues i
      JOIN issue_dependencies d ON i.id = d.target_issue_id
      JOIN teams t ON i.team_id = t.id
      JOIN workflow_statuses s ON i.status_id = s.id
      WHERE d.source_issue_id = ${issueId} AND d.type = 'relates_to'
    `,
  ]);

  return {
    blocks: blocks as unknown[],
    blockedBy: blockedBy as unknown[],
    relatesTo: relatesTo as unknown[],
  };
}

async function detectCycle(sourceId: string, targetId: string): Promise<boolean> {
  const visited = new Set<string>();
  const stack = new Set<string>();

  async function dfs(nodeId: string): Promise<boolean> {
    if (stack.has(nodeId)) {
      return true;
    }

    if (visited.has(nodeId)) {
      return false;
    }

    visited.add(nodeId);
    stack.add(nodeId);

    const dependencies = await db.$queryRaw<Array<{ target_issue_id: string }>>`
      SELECT target_issue_id
      FROM issue_dependencies
      WHERE source_issue_id = ${nodeId} AND type = 'blocks'
    `;

    for (const dep of dependencies) {
      if (await dfs(dep.target_issue_id)) {
        return true;
      }
    }

    stack.delete(nodeId);
    return false;
  }

  visited.add(sourceId);
  stack.add(sourceId);

  const initialDeps = await db.$queryRaw<Array<{ target_issue_id: string }>>`
    SELECT target_issue_id
    FROM issue_dependencies
    WHERE source_issue_id = ${targetId} AND type = 'blocks'
  `;

  for (const dep of initialDeps) {
    if (dep.target_issue_id === sourceId) {
      return true;
    }
    if (await dfs(dep.target_issue_id)) {
      return true;
    }
  }

  return false;
}

export async function getBlockedIssues(issueId: string): Promise<string[]> {
  const result = await db.$queryRaw<Array<{ target_issue_id: string }>>`
    SELECT target_issue_id
    FROM issue_dependencies
    WHERE source_issue_id = ${issueId} AND type = 'blocks'
  `;

  return result.map((r) => r.target_issue_id);
}

export async function isIssueBlocked(issueId: string): Promise<boolean> {
  const result = await db.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint as count
    FROM issue_dependencies d
    JOIN issues i ON d.source_issue_id = i.id
    JOIN workflow_statuses s ON i.status_id = s.id
    WHERE d.target_issue_id = ${issueId}
      AND d.type = 'blocks'
      AND s.type != 'completed'
      AND s.type != 'canceled'
  `;

  return Number(result[0]?.count || 0) > 0;
}
