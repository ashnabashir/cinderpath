import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const REALISTIC_ISSUE_DATA = [
  {
    title: 'Implement user authentication with OAuth2',
    description: 'Add support for OAuth2 authentication providers (Google, GitHub, Microsoft). Include token refresh logic and proper error handling for expired tokens.',
    priority: 4,
    estimate: 13,
    status: 'IN_PROGRESS',
  },
  {
    title: 'Fix memory leak in WebSocket connection handler',
    description: 'Investigation shows that WebSocket connections are not being properly cleaned up when clients disconnect, causing memory to grow over time. Need to add proper cleanup in the disconnect handler.',
    priority: 4,
    estimate: 8,
    status: 'TODO',
  },
  {
    title: 'Add pagination to issues list API',
    description: 'Currently returning all issues at once which is causing performance problems. Implement cursor-based pagination with limit/offset support.',
    priority: 3,
    estimate: 5,
    status: 'IN_PROGRESS',
  },
  {
    title: 'Optimize database queries for dashboard metrics',
    description: 'Dashboard is loading slowly due to N+1 query problem in metrics calculation. Need to add proper joins and aggregations.',
    priority: 3,
    estimate: 8,
    status: 'TODO',
  },
  {
    title: 'Implement file upload for issue attachments',
    description: 'Users should be able to attach files (images, PDFs, documents) to issues. Support drag-and-drop upload with progress indicators.',
    priority: 2,
    estimate: 13,
    status: 'TODO',
  },
  {
    title: 'Add keyboard shortcuts for common actions',
    description: 'Implement keyboard shortcuts: Cmd+K for command palette, C for create issue, / for search, N for notifications, etc.',
    priority: 2,
    estimate: 5,
    status: 'BACKLOG',
  },
  {
    title: 'Fix issue number collision in concurrent creation',
    description: 'Race condition causing duplicate issue numbers when multiple issues are created simultaneously. Need to use database-level locking or atomic increment.',
    priority: 4,
    estimate: 3,
    status: 'IN_PROGRESS',
  },
  {
    title: 'Add email notifications for mentions',
    description: 'Send email notifications when users are @mentioned in comments or issue descriptions. Use queued jobs to avoid blocking requests.',
    priority: 2,
    estimate: 8,
    status: 'BACKLOG',
  },
  {
    title: 'Implement custom fields for issues',
    description: 'Allow workspace admins to define custom fields (text, number, select, multiselect, date, etc.) that appear on all issues.',
    priority: 2,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Add issue templates',
    description: 'Create reusable issue templates for common issue types (bug report, feature request, etc.) with pre-filled fields and checklists.',
    priority: 2,
    estimate: 8,
    status: 'DONE',
  },
  {
    title: 'Fix CSS layout bug on mobile devices',
    description: 'Issue list layout breaks on mobile devices below 768px width. The status badges overlap with the issue title.',
    priority: 3,
    estimate: 2,
    status: 'IN_PROGRESS',
  },
  {
    title: 'Implement SLA tracking and breach notifications',
    description: 'Add SLA policies with response and resolution time targets. Send notifications when SLAs are approaching breach or have been breached.',
    priority: 2,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Add bulk operations for issues',
    description: 'Allow users to select multiple issues and perform bulk actions: change status, assignee, priority, labels, project, cycle.',
    priority: 3,
    estimate: 8,
    status: 'TODO',
  },
  {
    title: 'Optimize bundle size for faster page loads',
    description: 'Current bundle is 850KB gzipped. Use code splitting, tree shaking, and dynamic imports to reduce to under 400KB.',
    priority: 2,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Add activity feed for workspace',
    description: 'Show real-time activity feed of all actions in the workspace: issues created, comments added, status changes, etc.',
    priority: 2,
    estimate: 8,
    status: 'DONE',
  },
  {
    title: 'Implement saved views and filters',
    description: 'Allow users to save custom filter combinations as views. Support personal and shared views. Include keyboard shortcut to quickly access views.',
    priority: 2,
    estimate: 13,
    status: 'DONE',
  },
  {
    title: 'Add Markdown support in issue descriptions',
    description: 'Support full Markdown syntax in issue descriptions and comments including code blocks, tables, task lists, and image embedding.',
    priority: 2,
    estimate: 5,
    status: 'DONE',
  },
  {
    title: 'Fix timezone issues in date pickers',
    description: 'Dates are being displayed in UTC instead of user\'s local timezone. All date/time should respect user\'s timezone preference.',
    priority: 3,
    estimate: 5,
    status: 'TODO',
  },
  {
    title: 'Implement issue dependencies and blocking',
    description: 'Allow issues to be marked as blocked by or blocking other issues. Show dependency graph visualization.',
    priority: 2,
    estimate: 13,
    status: 'DONE',
  },
  {
    title: 'Add parent/sub-issue hierarchy',
    description: 'Support hierarchical issues where large issues can be broken down into smaller sub-issues. Auto-calculate parent completion based on children.',
    priority: 2,
    estimate: 13,
    status: 'DONE',
  },
  {
    title: 'Implement workflow automation rules',
    description: 'Create automation rules: "When issue status changes to Done, move to next cycle" or "When priority is set to Urgent, notify team lead".',
    priority: 2,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Add audit log for all mutations',
    description: 'Track all create/update/delete operations with who did what and when. Include before/after values for updates. Searchable and exportable.',
    priority: 2,
    estimate: 8,
    status: 'BACKLOG',
  },
  {
    title: 'Fix search relevance scoring',
    description: 'Search results aren\'t ordered by relevance. Exact title matches should rank higher than description matches.',
    priority: 2,
    estimate: 3,
    status: 'TODO',
  },
  {
    title: 'Add export functionality for issues',
    description: 'Allow exporting issues to CSV, JSON formats with all fields and relationships. Support filtered export.',
    priority: 2,
    estimate: 5,
    status: 'BACKLOG',
  },
  {
    title: 'Implement real-time collaboration indicators',
    description: 'Show who is currently viewing an issue. Display typing indicators when someone is composing a comment.',
    priority: 1,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Add GitHub integration for automatic issue creation',
    description: 'Automatically create issues from GitHub issues, pull requests, and code comments. Bidirectional sync.',
    priority: 1,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Fix notification badge not updating',
    description: 'Notification count badge in header doesn\'t update in real-time. Need to implement WebSocket subscription for notification events.',
    priority: 3,
    estimate: 3,
    status: 'TODO',
  },
  {
    title: 'Add Slack integration for notifications',
    description: 'Send Slack notifications for important events. Allow users to link their Slack accounts and configure notification preferences.',
    priority: 1,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Implement analytics dashboard',
    description: 'Create analytics dashboard with charts for issue velocity, cycle time, burndown, team productivity metrics, etc.',
    priority: 2,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Add comment reactions and emoji support',
    description: 'Allow users to react to comments with emoji. Display reaction counts and who reacted with what.',
    priority: 1,
    estimate: 5,
    status: 'DONE',
  },
  {
    title: 'Fix comment edit losing focus',
    description: 'When editing a comment, clicking outside should save the edit, but currently it loses the changes.',
    priority: 2,
    estimate: 2,
    status: 'TODO',
  },
  {
    title: 'Implement project roadmap view',
    description: 'Timeline view showing all projects, their milestones, and progress. Support drag-and-drop to adjust dates.',
    priority: 2,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Add team capacity planning',
    description: 'Show team capacity vs. assigned work for each cycle. Warn when team is over-committed.',
    priority: 2,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Fix drag-and-drop lag on board view',
    description: 'Dragging issues between columns has noticeable lag with 50+ issues on board. Need to optimize rendering.',
    priority: 3,
    estimate: 5,
    status: 'TODO',
  },
  {
    title: 'Add issue duplication feature',
    description: 'Allow duplicating issues to quickly create similar issues. Copy all fields, labels, and optionally comments.',
    priority: 1,
    estimate: 3,
    status: 'BACKLOG',
  },
  {
    title: 'Implement smart issue suggestions',
    description: 'When creating an issue, suggest similar existing issues to prevent duplicates. Use NLP to analyze title/description similarity.',
    priority: 1,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Add two-factor authentication',
    description: 'Implement TOTP-based 2FA for enhanced security. Support backup codes and recovery flow.',
    priority: 2,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Fix API rate limiting not working',
    description: 'Rate limiting middleware isn\'t properly tracking requests per user. Need to fix Redis key structure.',
    priority: 4,
    estimate: 2,
    status: 'IN_PROGRESS',
  },
  {
    title: 'Add issue labels with colors',
    description: 'Create label system with customizable colors. Support filtering by labels and label autocomplete.',
    priority: 2,
    estimate: 5,
    status: 'DONE',
  },
  {
    title: 'Implement cycle/sprint planning view',
    description: 'Dedicated view for planning cycles. Drag issues from backlog into cycle, see team velocity and capacity.',
    priority: 2,
    estimate: 13,
    status: 'BACKLOG',
  },
  {
    title: 'Add issue import from CSV',
    description: 'Allow bulk importing issues from CSV files. Validate format and show preview before import.',
    priority: 1,
    estimate: 8,
    status: 'BACKLOG',
  },
  {
    title: 'Fix memory usage spike during large exports',
    description: 'Exporting large datasets (10k+ issues) causes memory to spike and sometimes OOM crashes. Need to stream the export.',
    priority: 3,
    estimate: 5,
    status: 'TODO',
  },
  {
    title: 'Add Gantt chart view for projects',
    description: 'Visual Gantt chart showing project timeline, dependencies, and critical path. Support zoom levels (day/week/month).',
    priority: 1,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Implement GraphQL API',
    description: 'Add GraphQL API alongside REST API for more flexible querying. Use DataLoader to avoid N+1 problems.',
    priority: 1,
    estimate: 34,
    status: 'BACKLOG',
  },
  {
    title: 'Fix security vulnerability in dependency',
    description: 'npm audit shows high severity vulnerability in jsonwebtoken. Need to update to latest version and test thoroughly.',
    priority: 4,
    estimate: 2,
    status: 'TODO',
  },
  {
    title: 'Add multi-select dropdown for assignees',
    description: 'Currently issues can only have one assignee. Support multiple assignees per issue.',
    priority: 2,
    estimate: 8,
    status: 'BACKLOG',
  },
  {
    title: 'Implement offline support with service worker',
    description: 'Add service worker for offline support. Cache critical resources and sync changes when back online.',
    priority: 1,
    estimate: 21,
    status: 'BACKLOG',
  },
  {
    title: 'Fix CORS errors on API requests',
    description: 'CORS configuration is too restrictive. Need to allow requests from staging and production domains.',
    priority: 3,
    estimate: 1,
    status: 'TODO',
  },
  {
    title: 'Add dark mode support',
    description: 'Implement dark mode theme. Respect system preference and allow manual toggle. Persist preference.',
    priority: 1,
    estimate: 8,
    status: 'BACKLOG',
  },
  {
    title: 'Optimize image loading with lazy loading',
    description: 'Implement lazy loading for issue attachments and avatars. Use intersection observer for viewport-based loading.',
    priority: 2,
    estimate: 3,
    status: 'BACKLOG',
  },
];

async function main() {
  console.log('Starting seed...');

  const hashedPassword = await argon2.hash('password123');

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@cinderpath.app' },
    update: {},
    create: {
      email: 'admin@cinderpath.app',
      name: 'Admin User',
      passwordHash: hashedPassword,
    },
  });

  const devUser = await prisma.user.upsert({
    where: { email: 'dev@cinderpath.app' },
    update: {},
    create: {
      email: 'dev@cinderpath.app',
      name: 'Dev User',
      passwordHash: hashedPassword,
    },
  });

  const pmUser = await prisma.user.upsert({
    where: { email: 'pm@cinderpath.app' },
    update: {},
    create: {
      email: 'pm@cinderpath.app',
      name: 'Product Manager',
      passwordHash: hashedPassword,
    },
  });

  const designerUser = await prisma.user.upsert({
    where: { email: 'designer@cinderpath.app' },
    update: {},
    create: {
      email: 'designer@cinderpath.app',
      name: 'UX Designer',
      passwordHash: hashedPassword,
    },
  });

  const qaUser = await prisma.user.upsert({
    where: { email: 'qa@cinderpath.app' },
    update: {},
    create: {
      email: 'qa@cinderpath.app',
      name: 'QA Engineer',
      passwordHash: hashedPassword,
    },
  });

  const acmeWorkspace = await prisma.workspace.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme',
    },
  });

  const startupWorkspace = await prisma.workspace.upsert({
    where: { slug: 'startup' },
    update: {},
    create: {
      name: 'Startup Inc',
      slug: 'startup',
    },
  });

  await prisma.workspaceMembership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: acmeWorkspace.id,
        userId: adminUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      userId: adminUser.id,
      role: 'OWNER',
    },
  });

  await prisma.workspaceMembership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: acmeWorkspace.id,
        userId: devUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      userId: devUser.id,
      role: 'MEMBER',
    },
  });

  await prisma.workspaceMembership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: acmeWorkspace.id,
        userId: pmUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      userId: pmUser.id,
      role: 'MEMBER',
    },
  });

  await prisma.workspaceMembership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: acmeWorkspace.id,
        userId: designerUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      userId: designerUser.id,
      role: 'MEMBER',
    },
  });

  await prisma.workspaceMembership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: acmeWorkspace.id,
        userId: qaUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      userId: qaUser.id,
      role: 'MEMBER',
    },
  });

  const engineeringTeam = await prisma.team.upsert({
    where: {
      workspaceId_key: {
        workspaceId: acmeWorkspace.id,
        key: 'ENG',
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      name: 'Engineering',
      key: 'ENG',
    },
  });

  const productTeam = await prisma.team.upsert({
    where: {
      workspaceId_key: {
        workspaceId: acmeWorkspace.id,
        key: 'PRODUCT',
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      name: 'Product',
      key: 'PRODUCT',
    },
  });

  const designTeam = await prisma.team.upsert({
    where: {
      workspaceId_key: {
        workspaceId: acmeWorkspace.id,
        key: 'DESIGN',
      },
    },
    update: {},
    create: {
      workspaceId: acmeWorkspace.id,
      name: 'Design',
      key: 'DESIGN',
    },
  });

  await prisma.teamMembership.upsert({
    where: {
      teamId_userId: {
        teamId: engineeringTeam.id,
        userId: devUser.id,
      },
    },
    update: {},
    create: {
      teamId: engineeringTeam.id,
      userId: devUser.id,
    },
  });

  await prisma.teamMembership.upsert({
    where: {
      teamId_userId: {
        teamId: engineeringTeam.id,
        userId: qaUser.id,
      },
    },
    update: {},
    create: {
      teamId: engineeringTeam.id,
      userId: qaUser.id,
    },
  });

  await prisma.teamMembership.upsert({
    where: {
      teamId_userId: {
        teamId: productTeam.id,
        userId: pmUser.id,
      },
    },
    update: {},
    create: {
      teamId: productTeam.id,
      userId: pmUser.id,
    },
  });

  await prisma.teamMembership.upsert({
    where: {
      teamId_userId: {
        teamId: designTeam.id,
        userId: designerUser.id,
      },
    },
    update: {},
    create: {
      teamId: designTeam.id,
      userId: designerUser.id,
    },
  });

  const authProject = await prisma.project.upsert({
    where: {
      id: 'auth-project',
    },
    update: {},
    create: {
      id: 'auth-project',
      teamId: engineeringTeam.id,
      name: 'Authentication System',
      description: 'Build secure authentication and authorization',
      status: 'active',
    },
  });

  const dashboardProject = await prisma.project.upsert({
    where: {
      id: 'dashboard-project',
    },
    update: {},
    create: {
      id: 'dashboard-project',
      teamId: engineeringTeam.id,
      name: 'Analytics Dashboard',
      description: 'Create comprehensive analytics and reporting',
      status: 'active',
    },
  });

  const mobileProject = await prisma.project.upsert({
    where: {
      id: 'mobile-project',
    },
    update: {},
    create: {
      id: 'mobile-project',
      teamId: engineeringTeam.id,
      name: 'Mobile App',
      description: 'iOS and Android mobile applications',
      status: 'planning',
    },
  });

  const sprint1 = await prisma.cycle.upsert({
    where: {
      id: 'sprint-1',
    },
    update: {},
    create: {
      id: 'sprint-1',
      teamId: engineeringTeam.id,
      name: 'Sprint 1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-14'),
    },
  });

  const sprint2 = await prisma.cycle.upsert({
    where: {
      id: 'sprint-2',
    },
    update: {},
    create: {
      id: 'sprint-2',
      teamId: engineeringTeam.id,
      name: 'Sprint 2',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-01-28'),
    },
  });

  const sprint3 = await prisma.cycle.upsert({
    where: {
      id: 'sprint-3',
    },
    update: {},
    create: {
      id: 'sprint-3',
      teamId: engineeringTeam.id,
      name: 'Sprint 3',
      startDate: new Date('2024-01-29'),
      endDate: new Date('2024-02-11'),
    },
  });

  const backlogStatus = await prisma.workflowStatus.upsert({
    where: {
      id: 'status-backlog',
    },
    update: {},
    create: {
      id: 'status-backlog',
      teamId: engineeringTeam.id,
      name: 'Backlog',
      type: 'BACKLOG',
      position: 0,
    },
  });

  const todoStatus = await prisma.workflowStatus.upsert({
    where: {
      id: 'status-todo',
    },
    update: {},
    create: {
      id: 'status-todo',
      teamId: engineeringTeam.id,
      name: 'Todo',
      type: 'TODO',
      position: 1,
    },
  });

  const inProgressStatus = await prisma.workflowStatus.upsert({
    where: {
      id: 'status-in-progress',
    },
    update: {},
    create: {
      id: 'status-in-progress',
      teamId: engineeringTeam.id,
      name: 'In Progress',
      type: 'IN_PROGRESS',
      position: 2,
    },
  });

  const doneStatus = await prisma.workflowStatus.upsert({
    where: {
      id: 'status-done',
    },
    update: {},
    create: {
      id: 'status-done',
      teamId: engineeringTeam.id,
      name: 'Done',
      type: 'DONE',
      position: 3,
    },
  });

  const bugLabel = await prisma.label.upsert({
    where: {
      id: 'label-bug',
    },
    update: {},
    create: {
      id: 'label-bug',
      workspaceId: acmeWorkspace.id,
      name: 'bug',
      color: '#d73a4a',
    },
  });

  const featureLabel = await prisma.label.upsert({
    where: {
      id: 'label-feature',
    },
    update: {},
    create: {
      id: 'label-feature',
      workspaceId: acmeWorkspace.id,
      name: 'feature',
      color: '#0075ca',
    },
  });

  const improvementLabel = await prisma.label.upsert({
    where: {
      id: 'label-improvement',
    },
    update: {},
    create: {
      id: 'label-improvement',
      workspaceId: acmeWorkspace.id,
      name: 'improvement',
      color: '#7057ff',
    },
  });

  const users = [adminUser, devUser, pmUser, designerUser, qaUser];
  const projects = [authProject, dashboardProject, mobileProject];
  const cycles = [sprint1, sprint2, sprint3];

  const statusMap: Record<string, any> = {
    'BACKLOG': backlogStatus,
    'TODO': todoStatus,
    'IN_PROGRESS': inProgressStatus,
    'DONE': doneStatus,
  };

  for (let i = 0; i < REALISTIC_ISSUE_DATA.length; i++) {
    const data = REALISTIC_ISSUE_DATA[i];
    const assignee = users[i % users.length];
    const project = projects[i % projects.length];
    const cycle = i < 15 ? sprint1 : i < 30 ? sprint2 : sprint3;
    const status = statusMap[data.status];

    await prisma.issue.upsert({
      where: {
        teamId_number: {
          teamId: engineeringTeam.id,
          number: i + 1,
        },
      },
      update: {},
      create: {
        teamId: engineeringTeam.id,
        number: i + 1,
        title: data.title,
        description: data.description,
        statusId: status.id,
        assigneeId: i % 3 === 0 ? assignee.id : null,
        creatorId: users[0].id,
        projectId: project.id,
        cycleId: cycle.id,
        priority: data.priority,
        estimate: data.estimate,
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('\nTest Accounts:');
  console.log('- admin@cinderpath.app / password123');
  console.log('- dev@cinderpath.app / password123');
  console.log('- pm@cinderpath.app / password123');
  console.log('- designer@cinderpath.app / password123');
  console.log('- qa@cinderpath.app / password123');
  console.log('\nWorkspaces:');
  console.log('- Acme Corporation (slug: acme)');
  console.log('- Startup Inc (slug: startup)');
  console.log('\nTeams:');
  console.log('- Engineering (ENG) - 50 issues created');
  console.log('- Product (PRODUCT)');
  console.log('- Design (DESIGN)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
