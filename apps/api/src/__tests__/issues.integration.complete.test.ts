import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { db } from '../lib/db';
import type { FastifyInstance } from 'fastify';
import { hashPassword } from '../lib/auth';
import fastify from 'fastify';
import { fastifyPlugin } from '../plugin';

let app: FastifyInstance;
let testUser: any;
let testWorkspace: any;
let testTeam: any;
let testProject: any;
let testCycle: any;
let testStatus: any;
let sessionCookie: string;

function authenticatedRequest(app: FastifyInstance, cookie: string) {
  return {
    get: (url: string) => app.inject({
      method: 'GET',
      url,
      headers: { cookie },
    }),
    post: (url: string) => ({
      send: (payload: any) => app.inject({
        method: 'POST',
        url,
        headers: { cookie },
        payload,
      }),
    }),
    patch: (url: string) => ({
      send: (payload: any) => app.inject({
        method: 'PATCH',
        url,
        headers: { cookie },
        payload,
      }),
    }),
    delete: (url: string) => app.inject({
      method: 'DELETE',
      url,
      headers: { cookie },
    }),
  };
}

beforeAll(async () => {
  app = fastify();
  await app.register(fastifyPlugin);

  testUser = await db.user.create({
    data: {
      email: `test-${Date.now()}@example.com`,
      name: 'Test User',
      passwordHash: await hashPassword('password123'),
    },
  });

  testWorkspace = await db.workspace.create({
    data: {
      name: 'Test Workspace',
      slug: `test-${Date.now()}`,
    },
  });

  await db.workspaceMembership.create({
    data: {
      workspaceId: testWorkspace.id,
      userId: testUser.id,
      role: 'OWNER',
    },
  });

  testTeam = await db.team.create({
    data: {
      workspaceId: testWorkspace.id,
      name: 'Test Team',
      key: 'TEST',
    },
  });

  await db.teamMembership.create({
    data: {
      teamId: testTeam.id,
      userId: testUser.id,
    },
  });

  testProject = await db.project.create({
    data: {
      teamId: testTeam.id,
      name: 'Test Project',
      status: 'active',
    },
  });

  testCycle = await db.cycle.create({
    data: {
      teamId: testTeam.id,
      name: 'Sprint 1',
      startDate: new Date(),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  testStatus = await db.workflowStatus.create({
    data: {
      teamId: testTeam.id,
      name: 'Todo',
      type: 'TODO',
      position: 0,
    },
  });

  const loginResponse = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: {
      email: testUser.email,
      password: 'password123',
    },
  });

  sessionCookie = loginResponse.headers['set-cookie']!;
});

afterAll(async () => {
  await db.issue.deleteMany({ where: { teamId: testTeam.id } });
  await db.workflowStatus.deleteMany({ where: { teamId: testTeam.id } });
  await db.cycle.deleteMany({ where: { teamId: testTeam.id } });
  await db.project.deleteMany({ where: { teamId: testTeam.id } });
  await db.teamMembership.deleteMany({ where: { teamId: testTeam.id } });
  await db.team.delete({ where: { id: testTeam.id } });
  await db.workspaceMembership.deleteMany({ where: { workspaceId: testWorkspace.id } });
  await db.workspace.delete({ where: { id: testWorkspace.id } });
  await db.user.delete({ where: { id: testUser.id } });
  await app.close();
});

afterEach(async () => {
  await db.comment.deleteMany({ where: { issue: { teamId: testTeam.id } } });
  await db.issueLabel.deleteMany({ where: { issue: { teamId: testTeam.id } } });
  await db.activityEvent.deleteMany({ where: { workspaceId: testWorkspace.id } });
  await db.notification.deleteMany({ where: { userId: testUser.id } });
});

describe('Issues API Integration - Complete Tests', () => {
  describe('POST /issues - Issue Creation', () => {
    it('should create issue with all fields', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues').send({
          teamId: testTeam.id,
          title: 'Complete feature implementation',
          description: 'Implement user authentication with OAuth',
          statusId: testStatus.id,
          assigneeId: testUser.id,
          projectId: testProject.id,
          cycleId: testCycle.id,
          priority: 3,
          estimate: 8,
        });

      expect(response.statusCode).toBe(201);
      expect(response.body).toMatchObject({
        title: 'Complete feature implementation',
        description: 'Implement user authentication with OAuth',
        priority: 3,
        estimate: 8,
        assigneeId: testUser.id,
        projectId: testProject.id,
        cycleId: testCycle.id,
        statusId: testStatus.id,
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.number).toBeGreaterThan(0);
      expect(response.body.createdAt).toBeDefined();
    });

    it('should validate required fields', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('should validate title length', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: '',
          statusId: testStatus.id,
        });

      expect(response.statusCode).toBe(400);
    });

    it('should auto-increment issue number within team', async () => {
      const response1 = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'First issue',
          statusId: testStatus.id,
        });

      const response2 = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Second issue',
          statusId: testStatus.id,
        });

      const response3 = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Third issue',
          statusId: testStatus.id,
        });

      expect(response1.statusCode).toBe(201);
      expect(response2.statusCode).toBe(201);
      expect(response3.statusCode).toBe(201);
      expect(response2.body.number).toBe(response1.body.number + 1);
      expect(response3.body.number).toBe(response2.body.number + 1);
    });

    it('should create activity event on issue creation', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Issue with activity tracking',
          statusId: testStatus.id,
        });

      expect(response.statusCode).toBe(201);

      const activityResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/activity?issueId=${response.body.id}`);

      expect(activityResponse.statusCode).toBe(200);
      const events = activityResponse.body;
      expect(events.length).toBeGreaterThan(0);
      
      const creationEvent = events.find((e: any) => e.eventType === 'ISSUE_CREATED');
      expect(creationEvent).toBeDefined();
      expect(creationEvent.actorId).toBe(testUser.id);
      expect(creationEvent.issueId).toBe(response.body.id);
    });

    it('should send notification to assignee when assigned', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Assigned issue',
          statusId: testStatus.id,
          assigneeId: testUser.id,
        });

      expect(response.statusCode).toBe(201);

      const notificationsResponse = await authenticatedRequest(app, sessionCookie)
        .get('/notifications');

      expect(notificationsResponse.statusCode).toBe(200);
      const notifications = notificationsResponse.body;
      
      const assignNotification = notifications.find(
        (n: any) => n.issueId === response.body.id && n.eventType === 'ISSUE_ASSIGNED'
      );
      
      expect(assignNotification).toBeDefined();
      expect(assignNotification.userId).toBe(testUser.id);
      expect(assignNotification.readAt).toBeNull();
    });

    it('should validate priority range (0-4)', async () => {
      const invalidPriorities = [-1, 5, 10, 999];

      for (const priority of invalidPriorities) {
        const response = await authenticatedRequest(app, sessionCookie)
          .post('/issues')
          .send({
            teamId: testTeam.id,
            title: 'Test issue',
            statusId: testStatus.id,
            priority,
          });

        expect(response.statusCode).toBe(400);
      }
    });

    it('should validate estimate is non-negative', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
          estimate: -5,
        });

      expect(response.statusCode).toBe(400);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/issues',
        payload: {
          teamId: testTeam.id,
          title: 'Unauthorized issue',
          statusId: testStatus.id,
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate team membership', async () => {
      const otherTeam = await db.team.create({
        data: {
          workspaceId: testWorkspace.id,
          name: 'Other Team',
          key: 'OTHER',
        },
      });

      const response = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: otherTeam.id,
          title: 'Unauthorized team issue',
          statusId: testStatus.id,
        });

      expect(response.statusCode).toBe(403);

      await db.team.delete({ where: { id: otherTeam.id } });
    });
  });

  describe('GET /issues/:id - Issue Retrieval', () => {
    it('should return issue with all details', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Detailed issue',
          description: 'Full description',
          statusId: testStatus.id,
          assigneeId: testUser.id,
          priority: 2,
          estimate: 5,
        });

      const getResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/issues/${createResponse.body.id}`);

      expect(getResponse.statusCode).toBe(200);
      expect(getResponse.body).toMatchObject({
        id: createResponse.body.id,
        title: 'Detailed issue',
        description: 'Full description',
        priority: 2,
        estimate: 5,
        assigneeId: testUser.id,
        statusId: testStatus.id,
      });
    });

    it('should include status information', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Issue with status',
          statusId: testStatus.id,
        });

      const getResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/issues/${createResponse.body.id}`);

      expect(getResponse.statusCode).toBe(200);
      expect(getResponse.body.status).toBeDefined();
      expect(getResponse.body.status.name).toBe('Todo');
      expect(getResponse.body.status.type).toBe('TODO');
    });

    it('should include assignee information', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Issue with assignee',
          statusId: testStatus.id,
          assigneeId: testUser.id,
        });

      const getResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/issues/${createResponse.body.id}`);

      expect(getResponse.statusCode).toBe(200);
      expect(getResponse.body.assignee).toBeDefined();
      expect(getResponse.body.assignee.id).toBe(testUser.id);
      expect(getResponse.body.assignee.name).toBe(testUser.name);
      expect(getResponse.body.assignee.email).toBe(testUser.email);
    });

    it('should return 404 for non-existent issue', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .get('/issues/non-existent-id');

      expect(response.statusCode).toBe(404);
      expect(response.body.error).toBeDefined();
    });

    it('should require authentication', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Protected issue',
          statusId: testStatus.id,
        });

      const response = await app.inject({
        method: 'GET',
        url: `/issues/${createResponse.body.id}`,
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PATCH /issues/:id - Issue Updates', () => {
    it('should update issue title', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Original title',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          title: 'Updated title',
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.title).toBe('Updated title');
    });

    it('should update issue description', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          description: 'Updated description with details',
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.description).toBe('Updated description with details');
    });

    it('should update issue status', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const inProgressStatus = await db.workflowStatus.create({
        data: {
          teamId: testTeam.id,
          name: 'In Progress',
          type: 'IN_PROGRESS',
          position: 1,
        },
      });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          statusId: inProgressStatus.id,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.statusId).toBe(inProgressStatus.id);
    });

    it('should update issue priority', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
          priority: 1,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          priority: 4,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.priority).toBe(4);
    });

    it('should update issue assignee', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          assigneeId: testUser.id,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.assigneeId).toBe(testUser.id);
    });

    it('should update issue estimate', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
          estimate: 3,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          estimate: 8,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.estimate).toBe(8);
    });

    it('should create activity event on update', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          title: 'Updated title',
        });

      const activityResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/activity?issueId=${createResponse.body.id}`);

      const updateEvent = activityResponse.body.find(
        (e: any) => e.eventType === 'ISSUE_UPDATED'
      );
      expect(updateEvent).toBeDefined();
    });

    it('should send notification on assignee change', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          assigneeId: testUser.id,
        });

      const notificationsResponse = await authenticatedRequest(app, sessionCookie)
        .get('/notifications');

      const notification = notificationsResponse.body.find(
        (n: any) => n.issueId === createResponse.body.id && n.eventType === 'ISSUE_ASSIGNED'
      );
      expect(notification).toBeDefined();
    });

    it('should validate update data', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          priority: 999,
        });

      expect(updateResponse.statusCode).toBe(400);
    });

    it('should handle concurrent updates gracefully', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const [update1, update2, update3] = await Promise.all([
        authenticatedRequest(app, sessionCookie)
          .patch(`/issues/${createResponse.body.id}`)
          .send({ priority: 1 }),
        authenticatedRequest(app, sessionCookie)
          .patch(`/issues/${createResponse.body.id}`)
          .send({ estimate: 5 }),
        authenticatedRequest(app, sessionCookie)
          .patch(`/issues/${createResponse.body.id}`)
          .send({ title: 'Concurrent update' }),
      ]);

      expect(update1.statusCode).toBe(200);
      expect(update2.statusCode).toBe(200);
      expect(update3.statusCode).toBe(200);
    });

    it('should update issue project', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          projectId: testProject.id,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.projectId).toBe(testProject.id);
    });

    it('should update issue cycle', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Test issue',
          statusId: testStatus.id,
        });

      const updateResponse = await authenticatedRequest(app, sessionCookie)
        .patch(`/issues/${createResponse.body.id}`)
        .send({
          cycleId: testCycle.id,
        });

      expect(updateResponse.statusCode).toBe(200);
      expect(updateResponse.body.cycleId).toBe(testCycle.id);
    });
  });

  describe('DELETE /issues/:id - Issue Deletion', () => {
    it('should delete issue', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'To be deleted',
          statusId: testStatus.id,
        });

      const deleteResponse = await authenticatedRequest(app, sessionCookie)
        .delete(`/issues/${createResponse.body.id}`);

      expect(deleteResponse.statusCode).toBe(204);

      const getResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/issues/${createResponse.body.id}`);

      expect(getResponse.statusCode).toBe(404);
    });

    it('should delete related comments', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Issue with comments',
          statusId: testStatus.id,
        });

      await db.comment.create({
        data: {
          issueId: createResponse.body.id,
          userId: testUser.id,
          content: 'Test comment',
        },
      });

      await authenticatedRequest(app, sessionCookie)
        .delete(`/issues/${createResponse.body.id}`);

      const comments = await db.comment.findMany({
        where: { issueId: createResponse.body.id },
      });

      expect(comments.length).toBe(0);
    });

    it('should delete related labels', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Issue with labels',
          statusId: testStatus.id,
        });

      const label = await db.label.create({
        data: {
          workspaceId: testWorkspace.id,
          name: `test-label-${Date.now()}`,
          color: '#FF0000',
        },
      });

      await db.issueLabel.create({
        data: {
          issueId: createResponse.body.id,
          labelId: label.id,
        },
      });

      await authenticatedRequest(app, sessionCookie)
        .delete(`/issues/${createResponse.body.id}`);

      const labels = await db.issueLabel.findMany({
        where: { issueId: createResponse.body.id },
      });

      expect(labels.length).toBe(0);
    });

    it('should create activity event on deletion', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'To be deleted',
          statusId: testStatus.id,
        });

      await authenticatedRequest(app, sessionCookie)
        .delete(`/issues/${createResponse.body.id}`);

      const activityResponse = await authenticatedRequest(app, sessionCookie)
        .get(`/activity?workspaceId=${testWorkspace.id}`);

      const deleteEvent = activityResponse.body.find(
        (e: any) => e.eventType === 'ISSUE_DELETED'
      );

      expect(deleteEvent).toBeDefined();
    });

    it('should require authorization', async () => {
      const createResponse = await authenticatedRequest(app, sessionCookie)
        .post('/issues')
        .send({
          teamId: testTeam.id,
          title: 'Protected issue',
          statusId: testStatus.id,
        });

      const response = await app.inject({
        method: 'DELETE',
        url: `/issues/${createResponse.body.id}`,
      });

      expect(response.statusCode).toBe(401);
    });

    it('should return 404 for non-existent issue', async () => {
      const response = await authenticatedRequest(app, sessionCookie)
        .delete('/issues/non-existent-id');

      expect(response.statusCode).toBe(404);
    });
  });
});
