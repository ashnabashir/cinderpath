import argon2 from 'argon2';
import { type FastifyRequest } from 'fastify';

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

export interface SessionData {
  userId: string;
  workspaceId?: string;
}

export function requireAuth(request: FastifyRequest): SessionData {
  if (!request.session.userId) {
    throw new Error('Not authenticated');
  }
  return request.session as SessionData;
}

export function requireWorkspace(request: FastifyRequest): Required<SessionData> {
  const session = requireAuth(request);
  if (!session.workspaceId) {
    throw new Error('No workspace selected');
  }
  return session as Required<SessionData>;
}
