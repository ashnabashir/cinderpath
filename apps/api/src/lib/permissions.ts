import { db } from './db.js';
import { ForbiddenError, NotFoundError } from './errors.js';

export async function checkWorkspaceAccess(
  userId: string,
  workspaceId: string
): Promise<{ role: string }> {
  const membership = await db.workspaceMembership.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
  });

  if (!membership) {
    throw new ForbiddenError('You do not have access to this workspace');
  }

  return { role: membership.role };
}

export async function checkTeamAccess(
  userId: string,
  teamId: string,
  workspaceId: string
): Promise<boolean> {
  const team = await db.team.findFirst({
    where: {
      id: teamId,
      workspaceId,
    },
  });

  if (!team) {
    throw new NotFoundError('Team not found');
  }

  const membership = await db.teamMembership.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId,
      },
    },
  });

  return !!membership;
}

export async function checkIssueAccess(
  userId: string,
  issueId: string,
  workspaceId: string
): Promise<boolean> {
  const issue = await db.issue.findFirst({
    where: {
      id: issueId,
      team: {
        workspaceId,
      },
    },
    include: {
      team: true,
    },
  });

  if (!issue) {
    throw new NotFoundError('Issue not found');
  }

  return true;
}

export async function checkProjectAccess(
  userId: string,
  projectId: string,
  workspaceId: string
): Promise<boolean> {
  const project = await db.project.findFirst({
    where: {
      id: projectId,
      team: {
        workspaceId,
      },
    },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  return true;
}

export function isWorkspaceAdmin(role: string): boolean {
  return role === 'owner' || role === 'admin';
}

export function isWorkspaceOwner(role: string): boolean {
  return role === 'owner';
}
