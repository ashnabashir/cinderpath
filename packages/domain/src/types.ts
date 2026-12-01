export type WorkspaceMemberRole = 'owner' | 'admin' | 'member';

export type ProjectStatus = 'active' | 'archived';

export type WorkflowStatusType = 'backlog' | 'unstarted' | 'started' | 'completed' | 'canceled';

export type IssuePriority = 0 | 1 | 2 | 3 | 4;

export const PRIORITY_LABELS: Record<IssuePriority, string> = {
  0: 'No Priority',
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Urgent',
};

export type ActivityEventType =
  | 'issue_created'
  | 'issue_updated'
  | 'issue_deleted'
  | 'issue_status_changed'
  | 'issue_assigned'
  | 'issue_unassigned'
  | 'comment_created'
  | 'comment_updated'
  | 'comment_deleted';

export type NotificationEventType =
  | 'issue_assigned'
  | 'issue_mentioned'
  | 'comment_mentioned'
  | 'comment_replied';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceMembership {
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  createdAt: Date;
}

export interface Team {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMembership {
  teamId: string;
  userId: string;
  createdAt: Date;
}

export interface Project {
  id: string;
  teamId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Cycle {
  id: string;
  teamId: string;
  name: string;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowStatus {
  id: string;
  teamId: string;
  name: string;
  type: WorkflowStatusType;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Issue {
  id: string;
  teamId: string;
  number: number;
  title: string;
  description: string | null;
  statusId: string;
  assigneeId: string | null;
  creatorId: string;
  projectId: string | null;
  cycleId: string | null;
  priority: IssuePriority;
  estimate: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Label {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
  createdAt: Date;
}

export interface IssueLabel {
  issueId: string;
  labelId: string;
  createdAt: Date;
}

export interface Comment {
  id: string;
  issueId: string;
  userId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Reaction {
  id: string;
  commentId: string;
  userId: string;
  emoji: string;
  createdAt: Date;
}

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  issueId: string | null;
  eventType: ActivityEventType;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  issueId: string | null;
  eventType: NotificationEventType;
  metadata: Record<string, unknown>;
  readAt: Date | null;
  createdAt: Date;
}

export interface SavedView {
  id: string;
  workspaceId: string;
  creatorId: string;
  name: string;
  filters: Record<string, unknown>;
  isShared: boolean;
  createdAt: Date;
  updatedAt: Date;
}
