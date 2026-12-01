import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const db = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const password = await argon2.hash('password123');

  const alice = await db.user.upsert({
    where: { email: 'alice@cinderpath.dev' },
    update: {},
    create: {
      email: 'alice@cinderpath.dev',
      name: 'Alice Chen',
      passwordHash: password,
      avatar: null,
    },
  });

  const bob = await db.user.upsert({
    where: { email: 'bob@cinderpath.dev' },
    update: {},
    create: {
      email: 'bob@cinderpath.dev',
      name: 'Bob Martinez',
      passwordHash: password,
      avatar: null,
    },
  });

  const carol = await db.user.upsert({
    where: { email: 'carol@cinderpath.dev' },
    update: {},
    create: {
      email: 'carol@cinderpath.dev',
      name: 'Carol Kim',
      passwordHash: password,
      avatar: null,
    },
  });

  const dave = await db.user.upsert({
    where: { email: 'dave@cinderpath.dev' },
    update: {},
    create: {
      email: 'dave@cinderpath.dev',
      name: 'Dave Johnson',
      passwordHash: password,
      avatar: null,
    },
  });

  const acme = await db.workspace.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme',
      avatar: null,
    },
  });

  const startup = await db.workspace.upsert({
    where: { slug: 'startup' },
    update: {},
    create: {
      name: 'Startup Inc',
      slug: 'startup',
      avatar: null,
    },
  });

  await db.workspaceMembership.upsert({
    where: {
      workspaceId_userId: { workspaceId: acme.id, userId: alice.id },
    },
    update: {},
    create: {
      workspaceId: acme.id,
      userId: alice.id,
      role: 'owner',
    },
  });

  await db.workspaceMembership.upsert({
    where: {
      workspaceId_userId: { workspaceId: acme.id, userId: bob.id },
    },
    update: {},
    create: {
      workspaceId: acme.id,
      userId: bob.id,
      role: 'admin',
    },
  });

  await db.workspaceMembership.upsert({
    where: {
      workspaceId_userId: { workspaceId: acme.id, userId: carol.id },
    },
    update: {},
    create: {
      workspaceId: acme.id,
      userId: carol.id,
      role: 'member',
    },
  });

  await db.workspaceMembership.upsert({
    where: {
      workspaceId_userId: { workspaceId: startup.id, userId: bob.id },
    },
    update: {},
    create: {
      workspaceId: startup.id,
      userId: bob.id,
      role: 'owner',
    },
  });

  await db.workspaceMembership.upsert({
    where: {
      workspaceId_userId: { workspaceId: startup.id, userId: dave.id },
    },
    update: {},
    create: {
      workspaceId: startup.id,
      userId: dave.id,
      role: 'member',
    },
  });

  const existing = await db.team.findFirst({
    where: { workspaceId: acme.id, key: 'ENG' },
  });

  const engTeam = existing || await db.team.create({
    data: {
      workspaceId: acme.id,
      name: 'Engineering',
      key: 'ENG',
    },
  });

  const existing2 = await db.team.findFirst({
    where: { workspaceId: acme.id, key: 'PROD' },
  });

  const prodTeam = existing2 || await db.team.create({
    data: {
      workspaceId: acme.id,
      name: 'Product',
      key: 'PROD',
    },
  });

  const existing3 = await db.team.findFirst({
    where: { workspaceId: startup.id, key: 'CORE' },
  });

  const coreTeam = existing3 || await db.team.create({
    data: {
      workspaceId: startup.id,
      name: 'Core Team',
      key: 'CORE',
    },
  });

  await db.teamMembership.upsert({
    where: {
      teamId_userId: { teamId: engTeam.id, userId: alice.id },
    },
    update: {},
    create: {
      teamId: engTeam.id,
      userId: alice.id,
    },
  });

  await db.teamMembership.upsert({
    where: {
      teamId_userId: { teamId: engTeam.id, userId: bob.id },
    },
    update: {},
    create: {
      teamId: engTeam.id,
      userId: bob.id,
    },
  });

  await db.teamMembership.upsert({
    where: {
      teamId_userId: { teamId: prodTeam.id, userId: carol.id },
    },
    update: {},
    create: {
      teamId: prodTeam.id,
      userId: carol.id,
    },
  });

  await db.teamMembership.upsert({
    where: {
      teamId_userId: { teamId: coreTeam.id, userId: bob.id },
    },
    update: {},
    create: {
      teamId: coreTeam.id,
      userId: bob.id,
    },
  });

  await db.teamMembership.upsert({
    where: {
      teamId_userId: { teamId: coreTeam.id, userId: dave.id },
    },
    update: {},
    create: {
      teamId: coreTeam.id,
      userId: dave.id,
    },
  });

  const projectExists = await db.project.findFirst({
    where: { teamId: engTeam.id, name: 'Platform' },
  });

  const platformProject = projectExists || await db.project.create({
    data: {
      teamId: engTeam.id,
      name: 'Platform',
      description: 'Core platform infrastructure and services',
      status: 'active',
    },
  });

  const projectExists2 = await db.project.findFirst({
    where: { teamId: prodTeam.id, name: 'Dashboard Redesign' },
  });

  const dashboardProject = projectExists2 || await db.project.create({
    data: {
      teamId: prodTeam.id,
      name: 'Dashboard Redesign',
      description: 'Revamp the main dashboard UI',
      status: 'active',
    },
  });

  const projectExists3 = await db.project.findFirst({
    where: { teamId: coreTeam.id, name: 'MVP Launch' },
  });

  const mvpProject = projectExists3 || await db.project.create({
    data: {
      teamId: coreTeam.id,
      name: 'MVP Launch',
      description: 'First product launch',
      status: 'active',
    },
  });

  const cycleExists = await db.cycle.findFirst({
    where: { teamId: engTeam.id, name: 'Sprint 1' },
  });

  const sprint1 = cycleExists || await db.cycle.create({
    data: {
      teamId: engTeam.id,
      name: 'Sprint 1',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-14'),
    },
  });

  const cycleExists2 = await db.cycle.findFirst({
    where: { teamId: engTeam.id, name: 'Sprint 2' },
  });

  const sprint2 = cycleExists2 || await db.cycle.create({
    data: {
      teamId: engTeam.id,
      name: 'Sprint 2',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-01-28'),
    },
  });

  const statusExists1 = await db.workflowStatus.findFirst({
    where: { teamId: engTeam.id, name: 'Backlog' },
  });

  const backlog = statusExists1 || await db.workflowStatus.create({
    data: {
      teamId: engTeam.id,
      name: 'Backlog',
      type: 'backlog',
      position: 0,
    },
  });

  const statusExists2 = await db.workflowStatus.findFirst({
    where: { teamId: engTeam.id, name: 'Todo' },
  });

  const todo = statusExists2 || await db.workflowStatus.create({
    data: {
      teamId: engTeam.id,
      name: 'Todo',
      type: 'unstarted',
      position: 1,
    },
  });

  const statusExists3 = await db.workflowStatus.findFirst({
    where: { teamId: engTeam.id, name: 'In Progress' },
  });

  const inProgress = statusExists3 || await db.workflowStatus.create({
    data: {
      teamId: engTeam.id,
      name: 'In Progress',
      type: 'started',
      position: 2,
    },
  });

  const statusExists4 = await db.workflowStatus.findFirst({
    where: { teamId: engTeam.id, name: 'In Review' },
  });

  const inReview = statusExists4 || await db.workflowStatus.create({
    data: {
      teamId: engTeam.id,
      name: 'In Review',
      type: 'started',
      position: 3,
    },
  });

  const statusExists5 = await db.workflowStatus.findFirst({
    where: { teamId: engTeam.id, name: 'Done' },
  });

  const done = statusExists5 || await db.workflowStatus.create({
    data: {
      teamId: engTeam.id,
      name: 'Done',
      type: 'completed',
      position: 4,
    },
  });

  const statusExists6 = await db.workflowStatus.findFirst({
    where: { teamId: prodTeam.id, name: 'Backlog' },
  });

  const prodBacklog = statusExists6 || await db.workflowStatus.create({
    data: {
      teamId: prodTeam.id,
      name: 'Backlog',
      type: 'backlog',
      position: 0,
    },
  });

  const statusExists7 = await db.workflowStatus.findFirst({
    where: { teamId: prodTeam.id, name: 'Todo' },
  });

  const prodTodo = statusExists7 || await db.workflowStatus.create({
    data: {
      teamId: prodTeam.id,
      name: 'Todo',
      type: 'unstarted',
      position: 1,
    },
  });

  const statusExists8 = await db.workflowStatus.findFirst({
    where: { teamId: prodTeam.id, name: 'Done' },
  });

  const prodDone = statusExists8 || await db.workflowStatus.create({
    data: {
      teamId: prodTeam.id,
      name: 'Done',
      type: 'completed',
      position: 2,
    },
  });

  const statusExists9 = await db.workflowStatus.findFirst({
    where: { teamId: coreTeam.id, name: 'Backlog' },
  });

  const coreBacklog = statusExists9 || await db.workflowStatus.create({
    data: {
      teamId: coreTeam.id,
      name: 'Backlog',
      type: 'backlog',
      position: 0,
    },
  });

  const statusExists10 = await db.workflowStatus.findFirst({
    where: { teamId: coreTeam.id, name: 'In Progress' },
  });

  const coreInProgress = statusExists10 || await db.workflowStatus.create({
    data: {
      teamId: coreTeam.id,
      name: 'In Progress',
      type: 'started',
      position: 1,
    },
  });

  const statusExists11 = await db.workflowStatus.findFirst({
    where: { teamId: coreTeam.id, name: 'Complete' },
  });

  const coreComplete = statusExists11 || await db.workflowStatus.create({
    data: {
      teamId: coreTeam.id,
      name: 'Complete',
      type: 'completed',
      position: 2,
    },
  });

  const labelExists1 = await db.label.findFirst({
    where: { workspaceId: acme.id, name: 'bug' },
  });

  const bugLabel = labelExists1 || await db.label.create({
    data: {
      workspaceId: acme.id,
      name: 'bug',
      color: '#E74C3C',
    },
  });

  const labelExists2 = await db.label.findFirst({
    where: { workspaceId: acme.id, name: 'feature' },
  });

  const featureLabel = labelExists2 || await db.label.create({
    data: {
      workspaceId: acme.id,
      name: 'feature',
      color: '#3498DB',
    },
  });

  const labelExists3 = await db.label.findFirst({
    where: { workspaceId: acme.id, name: 'enhancement' },
  });

  const enhancementLabel = labelExists3 || await db.label.create({
    data: {
      workspaceId: acme.id,
      name: 'enhancement',
      color: '#2ECC71',
    },
  });

  const issueExists1 = await db.issue.findFirst({
    where: { teamId: engTeam.id, number: 1 },
  });

  const issue1 = issueExists1 || await db.issue.create({
    data: {
      teamId: engTeam.id,
      number: 1,
      title: 'Set up authentication system',
      description: 'Implement session-based auth with Argon2 password hashing',
      statusId: done.id,
      assigneeId: alice.id,
      creatorId: alice.id,
      projectId: platformProject.id,
      cycleId: sprint1.id,
      priority: 4,
      estimate: 8,
    },
  });

  const issueExists2 = await db.issue.findFirst({
    where: { teamId: engTeam.id, number: 2 },
  });

  const issue2 = issueExists2 || await db.issue.create({
    data: {
      teamId: engTeam.id,
      number: 2,
      title: 'Add WebSocket support for real-time updates',
      description: 'Integrate @fastify/websocket for live issue updates across clients',
      statusId: inProgress.id,
      assigneeId: bob.id,
      creatorId: alice.id,
      projectId: platformProject.id,
      cycleId: sprint2.id,
      priority: 3,
      estimate: 5,
    },
  });

  const issueExists3 = await db.issue.findFirst({
    where: { teamId: engTeam.id, number: 3 },
  });

  const issue3 = issueExists3 || await db.issue.create({
    data: {
      teamId: engTeam.id,
      number: 3,
      title: 'Implement full-text search',
      description: 'Add PostgreSQL full-text search for issues and comments',
      statusId: todo.id,
      assigneeId: alice.id,
      creatorId: bob.id,
      projectId: platformProject.id,
      cycleId: sprint2.id,
      priority: 2,
      estimate: 3,
    },
  });

  const issueExists4 = await db.issue.findFirst({
    where: { teamId: engTeam.id, number: 4 },
  });

  const issue4 = issueExists4 || await db.issue.create({
    data: {
      teamId: engTeam.id,
      number: 4,
      title: 'Fix workspace switching bug',
      description: 'Session workspace ID not persisting after page reload',
      statusId: inReview.id,
      assigneeId: bob.id,
      creatorId: carol.id,
      projectId: platformProject.id,
      priority: 4,
      estimate: 2,
    },
  });

  const issueExists5 = await db.issue.findFirst({
    where: { teamId: engTeam.id, number: 5 },
  });

  const issue5 = issueExists5 || await db.issue.create({
    data: {
      teamId: engTeam.id,
      number: 5,
      title: 'Optimize database queries',
      description: 'Add indexes and optimize N+1 query issues',
      statusId: backlog.id,
      assigneeId: null,
      creatorId: alice.id,
      projectId: platformProject.id,
      priority: 1,
      estimate: 5,
    },
  });

  const issueExists6 = await db.issue.findFirst({
    where: { teamId: prodTeam.id, number: 1 },
  });

  const prodIssue1 = issueExists6 || await db.issue.create({
    data: {
      teamId: prodTeam.id,
      number: 1,
      title: 'Design new dashboard layout',
      description: 'Create Figma mockups for the refreshed dashboard',
      statusId: prodDone.id,
      assigneeId: carol.id,
      creatorId: carol.id,
      projectId: dashboardProject.id,
      priority: 3,
      estimate: 8,
    },
  });

  const issueExists7 = await db.issue.findFirst({
    where: { teamId: prodTeam.id, number: 2 },
  });

  const prodIssue2 = issueExists7 || await db.issue.create({
    data: {
      teamId: prodTeam.id,
      number: 2,
      title: 'User research on navigation patterns',
      description: 'Conduct interviews with 10 users about current navigation pain points',
      statusId: prodTodo.id,
      assigneeId: carol.id,
      creatorId: carol.id,
      projectId: dashboardProject.id,
      priority: 2,
      estimate: 13,
    },
  });

  const issueExists8 = await db.issue.findFirst({
    where: { teamId: coreTeam.id, number: 1 },
  });

  const coreIssue1 = issueExists8 || await db.issue.create({
    data: {
      teamId: coreTeam.id,
      number: 1,
      title: 'Build landing page',
      description: 'Create marketing landing page with Cinderpath branding',
      statusId: coreInProgress.id,
      assigneeId: dave.id,
      creatorId: bob.id,
      projectId: mvpProject.id,
      priority: 4,
      estimate: 5,
    },
  });

  await db.issueLabel.upsert({
    where: {
      issueId_labelId: { issueId: issue2.id, labelId: featureLabel.id },
    },
    update: {},
    create: {
      issueId: issue2.id,
      labelId: featureLabel.id,
    },
  });

  await db.issueLabel.upsert({
    where: {
      issueId_labelId: { issueId: issue3.id, labelId: featureLabel.id },
    },
    update: {},
    create: {
      issueId: issue3.id,
      labelId: featureLabel.id,
    },
  });

  await db.issueLabel.upsert({
    where: {
      issueId_labelId: { issueId: issue4.id, labelId: bugLabel.id },
    },
    update: {},
    create: {
      issueId: issue4.id,
      labelId: bugLabel.id,
    },
  });

  await db.issueLabel.upsert({
    where: {
      issueId_labelId: { issueId: issue5.id, labelId: enhancementLabel.id },
    },
    update: {},
    create: {
      issueId: issue5.id,
      labelId: enhancementLabel.id,
    },
  });

  const commentExists1 = await db.comment.findFirst({
    where: { issueId: issue2.id, userId: alice.id },
  });

  if (!commentExists1) {
    await db.comment.create({
      data: {
        issueId: issue2.id,
        userId: alice.id,
        content: 'Great work on this! The WebSocket integration is coming along nicely.',
      },
    });
  }

  const commentExists2 = await db.comment.findFirst({
    where: { issueId: issue2.id, userId: bob.id },
  });

  if (!commentExists2) {
    await db.comment.create({
      data: {
        issueId: issue2.id,
        userId: bob.id,
        content: 'Thanks! Just need to finish the reconnection logic and we should be good.',
      },
    });
  }

  const commentExists3 = await db.comment.findFirst({
    where: { issueId: issue4.id, userId: carol.id },
  });

  if (!commentExists3) {
    await db.comment.create({
      data: {
        issueId: issue4.id,
        userId: carol.id,
        content: 'This is a blocker for testing. Can we prioritize?',
      },
    });
  }

  const commentExists4 = await db.comment.findFirst({
    where: { issueId: issue4.id, userId: bob.id },
  });

  if (!commentExists4) {
    await db.comment.create({
      data: {
        issueId: issue4.id,
        userId: bob.id,
        content: 'On it! Should have a fix ready today.',
      },
    });
  }

  console.log('✅ Database seeded successfully!');
  console.log('\n📧 Test Accounts:');
  console.log('  alice@cinderpath.dev / password123 (Acme owner)');
  console.log('  bob@cinderpath.dev / password123 (Both workspaces)');
  console.log('  carol@cinderpath.dev / password123 (Acme member)');
  console.log('  dave@cinderpath.dev / password123 (Startup member)');
  console.log('\n🏢 Workspaces:');
  console.log('  Acme Corporation (slug: acme)');
  console.log('  Startup Inc (slug: startup)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
