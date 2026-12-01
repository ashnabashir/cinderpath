/**
 * Application-wide constants and configuration values
 * Provides type-safe constants for the entire application
 */

export const APP_NAME = 'Cinderpath';
export const APP_DESCRIPTION = 'Turn ambiguous work into a visible path';
export const APP_VERSION = '0.1.0';

/**
 * API Configuration
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export const API_TIMEOUT = 30000; // 30 seconds
export const API_RETRY_ATTEMPTS = 3;
export const API_RETRY_DELAY = 1000; // 1 second

/**
 * Authentication Configuration
 */
export const SESSION_COOKIE_NAME = 'sessionId';
export const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days
export const TOKEN_REFRESH_INTERVAL = 15 * 60 * 1000; // 15 minutes

/**
 * Pagination Configuration
 */
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/**
 * Issue Priority Levels
 */
export const PRIORITIES = {
  NONE: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4,
} as const;

export const PRIORITY_LABELS: Record<number, string> = {
  [PRIORITIES.NONE]: 'None',
  [PRIORITIES.LOW]: 'Low',
  [PRIORITIES.MEDIUM]: 'Medium',
  [PRIORITIES.HIGH]: 'High',
  [PRIORITIES.URGENT]: 'Urgent',
};

export const PRIORITY_COLORS: Record<number, string> = {
  [PRIORITIES.NONE]: '#6B7280',
  [PRIORITIES.LOW]: '#10B981',
  [PRIORITIES.MEDIUM]: '#F59E0B',
  [PRIORITIES.HIGH]: '#EF4444',
  [PRIORITIES.URGENT]: '#DC2626',
};

export const PRIORITY_ICONS: Record<number, string> = {
  [PRIORITIES.NONE]: '○',
  [PRIORITIES.LOW]: '↓',
  [PRIORITIES.MEDIUM]: '=',
  [PRIORITIES.HIGH]: '↑',
  [PRIORITIES.URGENT]: '⚠',
};

/**
 * Issue Status Types
 */
export const STATUS_TYPES = {
  BACKLOG: 'BACKLOG',
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
} as const;

export const STATUS_TYPE_LABELS: Record<string, string> = {
  [STATUS_TYPES.BACKLOG]: 'Backlog',
  [STATUS_TYPES.TODO]: 'Todo',
  [STATUS_TYPES.IN_PROGRESS]: 'In Progress',
  [STATUS_TYPES.DONE]: 'Done',
  [STATUS_TYPES.CANCELLED]: 'Cancelled',
};

export const STATUS_TYPE_COLORS: Record<string, string> = {
  [STATUS_TYPES.BACKLOG]: '#6B7280',
  [STATUS_TYPES.TODO]: '#3B82F6',
  [STATUS_TYPES.IN_PROGRESS]: '#8B5CF6',
  [STATUS_TYPES.DONE]: '#10B981',
  [STATUS_TYPES.CANCELLED]: '#EF4444',
};

/**
 * Workspace Roles
 */
export const WORKSPACE_ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
  GUEST: 'GUEST',
} as const;

export const WORKSPACE_ROLE_LABELS: Record<string, string> = {
  [WORKSPACE_ROLES.OWNER]: 'Owner',
  [WORKSPACE_ROLES.ADMIN]: 'Admin',
  [WORKSPACE_ROLES.MEMBER]: 'Member',
  [WORKSPACE_ROLES.GUEST]: 'Guest',
};

export const WORKSPACE_ROLE_PERMISSIONS: Record<string, string[]> = {
  [WORKSPACE_ROLES.OWNER]: [
    'workspace.delete',
    'workspace.settings.update',
    'workspace.members.add',
    'workspace.members.remove',
    'workspace.teams.create',
    'workspace.teams.delete',
    'workspace.projects.create',
    'workspace.projects.delete',
    'issues.create',
    'issues.update',
    'issues.delete',
    'comments.create',
    'comments.update',
    'comments.delete',
  ],
  [WORKSPACE_ROLES.ADMIN]: [
    'workspace.settings.update',
    'workspace.members.add',
    'workspace.teams.create',
    'workspace.projects.create',
    'issues.create',
    'issues.update',
    'issues.delete',
    'comments.create',
    'comments.update',
    'comments.delete',
  ],
  [WORKSPACE_ROLES.MEMBER]: [
    'issues.create',
    'issues.update',
    'comments.create',
    'comments.update',
  ],
  [WORKSPACE_ROLES.GUEST]: [
    'comments.create',
  ],
};

/**
 * Activity Event Types
 */
export const ACTIVITY_TYPES = {
  ISSUE_CREATED: 'ISSUE_CREATED',
  ISSUE_UPDATED: 'ISSUE_UPDATED',
  ISSUE_DELETED: 'ISSUE_DELETED',
  ISSUE_STATUS_CHANGED: 'ISSUE_STATUS_CHANGED',
  ISSUE_PRIORITY_CHANGED: 'ISSUE_PRIORITY_CHANGED',
  ISSUE_ASSIGNED: 'ISSUE_ASSIGNED',
  ISSUE_ARCHIVED: 'ISSUE_ARCHIVED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  COMMENT_UPDATED: 'COMMENT_UPDATED',
  COMMENT_DELETED: 'COMMENT_DELETED',
  LABEL_ADDED: 'LABEL_ADDED',
  LABEL_REMOVED: 'LABEL_REMOVED',
  PROJECT_CREATED: 'PROJECT_CREATED',
  PROJECT_UPDATED: 'PROJECT_UPDATED',
  PROJECT_DELETED: 'PROJECT_DELETED',
  CYCLE_CREATED: 'CYCLE_CREATED',
  CYCLE_UPDATED: 'CYCLE_UPDATED',
  CYCLE_COMPLETED: 'CYCLE_COMPLETED',
  TEAM_CREATED: 'TEAM_CREATED',
  TEAM_UPDATED: 'TEAM_UPDATED',
  MEMBER_ADDED: 'MEMBER_ADDED',
  MEMBER_REMOVED: 'MEMBER_REMOVED',
  SLA_VIOLATION: 'SLA_VIOLATION',
  AUTOMATION_EXECUTED: 'AUTOMATION_EXECUTED',
} as const;

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  [ACTIVITY_TYPES.ISSUE_CREATED]: 'created issue',
  [ACTIVITY_TYPES.ISSUE_UPDATED]: 'updated issue',
  [ACTIVITY_TYPES.ISSUE_DELETED]: 'deleted issue',
  [ACTIVITY_TYPES.ISSUE_STATUS_CHANGED]: 'changed status',
  [ACTIVITY_TYPES.ISSUE_PRIORITY_CHANGED]: 'changed priority',
  [ACTIVITY_TYPES.ISSUE_ASSIGNED]: 'assigned issue',
  [ACTIVITY_TYPES.ISSUE_ARCHIVED]: 'archived issue',
  [ACTIVITY_TYPES.COMMENT_ADDED]: 'added comment',
  [ACTIVITY_TYPES.COMMENT_UPDATED]: 'updated comment',
  [ACTIVITY_TYPES.COMMENT_DELETED]: 'deleted comment',
  [ACTIVITY_TYPES.LABEL_ADDED]: 'added label',
  [ACTIVITY_TYPES.LABEL_REMOVED]: 'removed label',
  [ACTIVITY_TYPES.PROJECT_CREATED]: 'created project',
  [ACTIVITY_TYPES.PROJECT_UPDATED]: 'updated project',
  [ACTIVITY_TYPES.PROJECT_DELETED]: 'deleted project',
  [ACTIVITY_TYPES.CYCLE_CREATED]: 'created cycle',
  [ACTIVITY_TYPES.CYCLE_UPDATED]: 'updated cycle',
  [ACTIVITY_TYPES.CYCLE_COMPLETED]: 'completed cycle',
  [ACTIVITY_TYPES.TEAM_CREATED]: 'created team',
  [ACTIVITY_TYPES.TEAM_UPDATED]: 'updated team',
  [ACTIVITY_TYPES.MEMBER_ADDED]: 'added member',
  [ACTIVITY_TYPES.MEMBER_REMOVED]: 'removed member',
  [ACTIVITY_TYPES.SLA_VIOLATION]: 'SLA violation',
  [ACTIVITY_TYPES.AUTOMATION_EXECUTED]: 'automation executed',
};

/**
 * Notification Types
 */
export const NOTIFICATION_TYPES = {
  ISSUE_ASSIGNED: 'ISSUE_ASSIGNED',
  ISSUE_MENTIONED: 'ISSUE_MENTIONED',
  COMMENT_MENTIONED: 'COMMENT_MENTIONED',
  COMMENT_REPLIED: 'COMMENT_REPLIED',
  ISSUE_STATUS_CHANGED: 'ISSUE_STATUS_CHANGED',
  SLA_VIOLATION: 'SLA_VIOLATION',
  AUTOMATION: 'AUTOMATION',
} as const;

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  [NOTIFICATION_TYPES.ISSUE_ASSIGNED]: 'Issue assigned to you',
  [NOTIFICATION_TYPES.ISSUE_MENTIONED]: 'You were mentioned in an issue',
  [NOTIFICATION_TYPES.COMMENT_MENTIONED]: 'You were mentioned in a comment',
  [NOTIFICATION_TYPES.COMMENT_REPLIED]: 'Someone replied to your comment',
  [NOTIFICATION_TYPES.ISSUE_STATUS_CHANGED]: 'Issue status changed',
  [NOTIFICATION_TYPES.SLA_VIOLATION]: 'SLA violation',
  [NOTIFICATION_TYPES.AUTOMATION]: 'Automation notification',
};

/**
 * Label Colors
 */
export const LABEL_COLORS = [
  { name: 'Red', value: '#EF4444' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Lime', value: '#84CC16' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Sky', value: '#0EA5E9' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Indigo', value: '#6366F1' },
  { name: 'Violet', value: '#8B5CF6' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'Fuchsia', value: '#D946EF' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Gray', value: '#6B7280' },
  { name: 'Slate', value: '#64748B' },
  { name: 'Zinc', value: '#71717A' },
];

/**
 * Keyboard Shortcuts
 */
export const KEYBOARD_SHORTCUTS = {
  COMMAND_PALETTE: ['meta', 'k'],
  SEARCH: ['/'],
  CREATE_ISSUE: ['c'],
  NOTIFICATIONS: ['n'],
  FOCUS_SEARCH: ['s'],
  GO_TO_DASHBOARD: ['g', 'd'],
  GO_TO_ISSUES: ['g', 'i'],
  GO_TO_BOARD: ['g', 'b'],
  GO_TO_SETTINGS: ['g', 's'],
  CLOSE_MODAL: ['escape'],
  SUBMIT_FORM: ['meta', 'enter'],
};

/**
 * Date Formats
 */
export const DATE_FORMATS = {
  SHORT: 'MMM d, yyyy',
  LONG: 'MMMM d, yyyy',
  FULL: 'EEEE, MMMM d, yyyy',
  TIME: 'h:mm a',
  DATETIME: 'MMM d, yyyy h:mm a',
  ISO: "yyyy-MM-dd'T'HH:mm:ss'Z'",
};

/**
 * File Upload Configuration
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_FILES_PER_UPLOAD = 10;
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export const FILE_TYPE_LABELS: Record<string, string> = {
  'image/jpeg': 'JPEG Image',
  'image/png': 'PNG Image',
  'image/gif': 'GIF Image',
  'image/webp': 'WebP Image',
  'application/pdf': 'PDF Document',
  'text/plain': 'Text File',
  'application/msword': 'Word Document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word Document',
  'application/vnd.ms-excel': 'Excel Spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel Spreadsheet',
};

/**
 * WebSocket Configuration
 */
export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
export const WS_RECONNECT_INTERVAL = 3000; // 3 seconds
export const WS_MAX_RECONNECT_ATTEMPTS = 10;
export const WS_HEARTBEAT_INTERVAL = 30000; // 30 seconds

/**
 * Cache Configuration
 */
export const CACHE_DURATION = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 60 * 60 * 1000, // 1 hour
  VERY_LONG: 24 * 60 * 60 * 1000, // 24 hours
};

/**
 * Validation Rules
 */
export const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL_REGEX: /^https?:\/\/.+/,
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
  MIN_TITLE_LENGTH: 1,
  MAX_TITLE_LENGTH: 255,
  MAX_DESCRIPTION_LENGTH: 50000,
  MIN_TEAM_KEY_LENGTH: 2,
  MAX_TEAM_KEY_LENGTH: 10,
  TEAM_KEY_REGEX: /^[A-Z]+$/,
  MIN_WORKSPACE_SLUG_LENGTH: 3,
  MAX_WORKSPACE_SLUG_LENGTH: 50,
  WORKSPACE_SLUG_REGEX: /^[a-z0-9-]+$/,
};

/**
 * UI Configuration
 */
export const UI = {
  TOAST_DURATION: 5000, // 5 seconds
  TOAST_MAX_VISIBLE: 3,
  MODAL_ANIMATION_DURATION: 200, // ms
  DROPDOWN_ANIMATION_DURATION: 150, // ms
  SIDEBAR_WIDTH: 240, // px
  HEADER_HEIGHT: 64, // px
  FOOTER_HEIGHT: 48, // px
  MOBILE_BREAKPOINT: 768, // px
  TABLET_BREAKPOINT: 1024, // px
  DESKTOP_BREAKPOINT: 1280, // px
};

/**
 * Colors (Cinderpath Brand)
 */
export const COLORS = {
  primary: {
    DEFAULT: '#E95F4D', // ember-coral
    50: '#FEF2F0',
    100: '#FDE5E1',
    200: '#FBCBC4',
    300: '#F8A799',
    400: '#F4836F',
    500: '#E95F4D', // main
    600: '#D44536',
    700: '#B03229',
    800: '#8E2922',
    900: '#6E211C',
  },
  accent: {
    DEFAULT: '#5FE9A0', // mint-accent
    50: '#EFFEF6',
    100: '#D9FDEB',
    200: '#B5FAD6',
    300: '#7EF5B8',
    400: '#5FE9A0', // main
    500: '#29D57A',
    600: '#1BAF5F',
    700: '#19894D',
    800: '#196C3F',
    900: '#175835',
  },
  ink: {
    DEFAULT: '#0F1419', // ink background
    50: '#F7F8F9',
    100: '#E5E7EB',
    200: '#D1D5DB',
    300: '#9CA3AF',
    400: '#6B7280',
    500: '#4B5563',
    600: '#374151',
    700: '#1F2937',
    800: '#111827',
    900: '#0F1419', // main
  },
  surface: {
    DEFAULT: '#1A1F26',
    light: '#2A2F36',
    lighter: '#3A3F46',
  },
};

/**
 * Z-Index Layers
 */
export const Z_INDEX = {
  base: 0,
  dropdown: 1000,
  sticky: 1100,
  fixed: 1200,
  modalBackdrop: 1300,
  modal: 1400,
  popover: 1500,
  tooltip: 1600,
  notification: 1700,
  commandPalette: 1800,
};

/**
 * Animation Durations
 */
export const ANIMATION = {
  FAST: '150ms',
  NORMAL: '250ms',
  SLOW: '350ms',
  VERY_SLOW: '500ms',
};

/**
 * Timing Functions
 */
export const EASING = {
  LINEAR: 'linear',
  EASE: 'ease',
  EASE_IN: 'ease-in',
  EASE_OUT: 'ease-out',
  EASE_IN_OUT: 'ease-in-out',
  SPRING: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
};

/**
 * Feature Flags
 */
export const FEATURES = {
  ENABLE_ANALYTICS: true,
  ENABLE_WEBHOOKS: true,
  ENABLE_AUTOMATIONS: true,
  ENABLE_SLA_TRACKING: true,
  ENABLE_CUSTOM_FIELDS: true,
  ENABLE_INTEGRATIONS: true,
  ENABLE_ADVANCED_SEARCH: true,
  ENABLE_BULK_OPERATIONS: true,
  ENABLE_EXPORT: true,
  ENABLE_COMMENTS: true,
  ENABLE_MENTIONS: true,
  ENABLE_REACTIONS: true,
  ENABLE_ATTACHMENTS: true,
  ENABLE_SAVED_VIEWS: true,
  ENABLE_COMMAND_PALETTE: true,
  ENABLE_KEYBOARD_SHORTCUTS: true,
  ENABLE_REALTIME_UPDATES: true,
  ENABLE_NOTIFICATIONS: true,
  ENABLE_ACTIVITY_FEED: true,
};

/**
 * External Links
 */
export const EXTERNAL_LINKS = {
  DOCUMENTATION: 'https://docs.cinderpath.app',
  SUPPORT: 'https://support.cinderpath.app',
  GITHUB: 'https://github.com/ashnabashir/cinderpath',
  TWITTER: 'https://twitter.com/cinderpath',
  STATUS_PAGE: 'https://status.cinderpath.app',
  CHANGELOG: 'https://cinderpath.app/changelog',
  BLOG: 'https://blog.cinderpath.app',
};

/**
 * Error Messages
 */
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  RATE_LIMIT: 'Too many requests. Please try again later.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed size.',
  INVALID_FILE_TYPE: 'Invalid file type. Please upload a supported file.',
};

/**
 * Success Messages
 */
export const SUCCESS_MESSAGES = {
  ISSUE_CREATED: 'Issue created successfully.',
  ISSUE_UPDATED: 'Issue updated successfully.',
  ISSUE_DELETED: 'Issue deleted successfully.',
  COMMENT_ADDED: 'Comment added successfully.',
  COMMENT_UPDATED: 'Comment updated successfully.',
  COMMENT_DELETED: 'Comment deleted successfully.',
  PROJECT_CREATED: 'Project created successfully.',
  PROJECT_UPDATED: 'Project updated successfully.',
  TEAM_CREATED: 'Team created successfully.',
  TEAM_UPDATED: 'Team updated successfully.',
  SETTINGS_SAVED: 'Settings saved successfully.',
  FILE_UPLOADED: 'File uploaded successfully.',
  COPIED_TO_CLIPBOARD: 'Copied to clipboard.',
};

/**
 * Chart Colors for Analytics
 */
export const CHART_COLORS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F97316', // orange
  '#6366F1', // indigo
  '#84CC16', // lime
];

/**
 * Markdown Editor Configuration
 */
export const MARKDOWN_TOOLBAR_ITEMS = [
  { icon: 'bold', action: 'bold', title: 'Bold' },
  { icon: 'italic', action: 'italic', title: 'Italic' },
  { icon: 'strikethrough', action: 'strikethrough', title: 'Strikethrough' },
  { type: 'separator' },
  { icon: 'heading', action: 'heading', title: 'Heading' },
  { icon: 'quote', action: 'quote', title: 'Quote' },
  { icon: 'code', action: 'code', title: 'Code' },
  { type: 'separator' },
  { icon: 'list-ul', action: 'unordered-list', title: 'Unordered List' },
  { icon: 'list-ol', action: 'ordered-list', title: 'Ordered List' },
  { icon: 'check-square', action: 'task-list', title: 'Task List' },
  { type: 'separator' },
  { icon: 'link', action: 'link', title: 'Link' },
  { icon: 'image', action: 'image', title: 'Image' },
  { icon: 'table', action: 'table', title: 'Table' },
  { type: 'separator' },
  { icon: 'preview', action: 'preview', title: 'Toggle Preview' },
  { icon: 'fullscreen', action: 'fullscreen', title: 'Toggle Fullscreen' },
];

/**
 * Default Workflow Statuses for New Teams
 */
export const DEFAULT_WORKFLOW_STATUSES = [
  { name: 'Backlog', type: STATUS_TYPES.BACKLOG, position: 0 },
  { name: 'Todo', type: STATUS_TYPES.TODO, position: 1 },
  { name: 'In Progress', type: STATUS_TYPES.IN_PROGRESS, position: 2 },
  { name: 'In Review', type: STATUS_TYPES.IN_PROGRESS, position: 3 },
  { name: 'Done', type: STATUS_TYPES.DONE, position: 4 },
];

/**
 * Issue Templates
 */
export const ISSUE_TEMPLATES = [
  {
    name: 'Bug Report',
    emoji: '🐛',
    description: 'Create a bug report to help us improve',
    template: `## Description
[Describe the bug in detail]

## Steps to Reproduce
1. 
2. 
3. 

## Expected Behavior
[What should happen]

## Actual Behavior
[What actually happens]

## Screenshots
[If applicable]

## Environment
- OS: 
- Browser: 
- Version: `,
  },
  {
    name: 'Feature Request',
    emoji: '✨',
    description: 'Suggest a new feature or enhancement',
    template: `## Problem Statement
[What problem does this solve?]

## Proposed Solution
[Describe your proposed solution]

## Alternatives Considered
[What other solutions did you consider?]

## Additional Context
[Any other relevant information]`,
  },
  {
    name: 'Task',
    emoji: '✓',
    description: 'Create a general task',
    template: `## Description
[What needs to be done]

## Acceptance Criteria
- [ ] 
- [ ] 
- [ ] 

## Notes
[Additional information]`,
  },
];
