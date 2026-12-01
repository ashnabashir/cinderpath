import { z } from 'zod';

export const workspaceMemberRoleSchema = z.enum(['owner', 'admin', 'member']);

export const projectStatusSchema = z.enum(['active', 'archived']);

export const workflowStatusTypeSchema = z.enum(['backlog', 'unstarted', 'started', 'completed', 'canceled']);

export const issuePrioritySchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

export const authSchema = {
  register: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1).max(100),
  }),
  login: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
};

export const workspaceSchema = {
  create: z.object({
    name: z.string().min(1).max(100),
    slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  }),
  update: z.object({
    name: z.string().min(1).max(100).optional(),
    slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/).optional(),
    avatar: z.string().url().nullable().optional(),
  }),
};

export const teamSchema = {
  create: z.object({
    name: z.string().min(1).max(100),
    key: z.string().min(2).max(5).regex(/^[A-Z]+$/),
  }),
  update: z.object({
    name: z.string().min(1).max(100).optional(),
    key: z.string().min(2).max(5).regex(/^[A-Z]+$/).optional(),
  }),
  addMember: z.object({
    userId: z.string().uuid(),
  }),
};

export const projectSchema = {
  create: z.object({
    teamId: z.string().uuid(),
    name: z.string().min(1).max(100),
    description: z.string().max(5000).nullable().optional(),
  }),
  update: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(5000).nullable().optional(),
    status: projectStatusSchema.optional(),
  }),
};

export const cycleSchema = {
  create: z.object({
    teamId: z.string().uuid(),
    name: z.string().min(1).max(100),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
  }),
  update: z.object({
    name: z.string().min(1).max(100).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
};

export const workflowStatusSchema = {
  create: z.object({
    teamId: z.string().uuid(),
    name: z.string().min(1).max(50),
    type: workflowStatusTypeSchema,
    position: z.number().int().min(0),
  }),
  update: z.object({
    name: z.string().min(1).max(50).optional(),
    type: workflowStatusTypeSchema.optional(),
    position: z.number().int().min(0).optional(),
  }),
};

export const issueSchema = {
  create: z.object({
    teamId: z.string().uuid(),
    title: z.string().min(1).max(200),
    description: z.string().max(50000).nullable().optional(),
    statusId: z.string().uuid().optional(),
    assigneeId: z.string().uuid().nullable().optional(),
    projectId: z.string().uuid().nullable().optional(),
    cycleId: z.string().uuid().nullable().optional(),
    priority: issuePrioritySchema.optional(),
    estimate: z.number().int().min(0).nullable().optional(),
  }),
  update: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(50000).nullable().optional(),
    statusId: z.string().uuid().optional(),
    assigneeId: z.string().uuid().nullable().optional(),
    projectId: z.string().uuid().nullable().optional(),
    cycleId: z.string().uuid().nullable().optional(),
    priority: issuePrioritySchema.optional(),
    estimate: z.number().int().min(0).nullable().optional(),
  }),
  list: z.object({
    teamId: z.string().uuid().optional(),
    statusId: z.string().uuid().optional(),
    assigneeId: z.string().uuid().optional(),
    projectId: z.string().uuid().optional(),
    cycleId: z.string().uuid().optional(),
    priority: issuePrioritySchema.optional(),
    search: z.string().max(200).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
  }),
};

export const labelSchema = {
  create: z.object({
    name: z.string().min(1).max(50),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  }),
  update: z.object({
    name: z.string().min(1).max(50).optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  }),
  addToIssue: z.object({
    labelId: z.string().uuid(),
  }),
};

export const commentSchema = {
  create: z.object({
    content: z.string().min(1).max(10000),
  }),
  update: z.object({
    content: z.string().min(1).max(10000),
  }),
};

export const reactionSchema = {
  create: z.object({
    emoji: z.string().min(1).max(10),
  }),
};

export const savedViewSchema = {
  create: z.object({
    name: z.string().min(1).max(100),
    filters: z.record(z.unknown()),
    isShared: z.boolean().optional(),
  }),
  update: z.object({
    name: z.string().min(1).max(100).optional(),
    filters: z.record(z.unknown()).optional(),
    isShared: z.boolean().optional(),
  }),
};
