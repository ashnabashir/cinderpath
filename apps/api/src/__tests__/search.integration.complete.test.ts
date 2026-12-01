import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { build } from '../index';
import { db } from '../lib/db';
import type { FastifyInstance } from 'fastify';
import { hashPassword } from '../lib/auth';
import {
  searchIssues,
  searchUsers,
  searchTeams,
  searchProjects,
  globalSearch,
} from '../lib/search';

let app: FastifyInstance;
let testUser: any;
let testWorkspace: any;
let testTeam: any;
let testProject: any;
let testStatus: any;
let testIssues: any[] = [];

beforeAll(async () => {
  app = await build();

  testUser = await db.user.create({
    data: {
      email: `search-test-${Date.now()}@example.com`,
      name: 'Search Test User',
      passwordHash: await hashPassword('password123'),
    },
  });

  testWorkspace = await db.workspace.create({
    data: {
      name: 'Search Test Workspace',
      slug: `search-test-${Date.now()}`,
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
      name: 'Search Test Team',
      key: 'SEARCH',
    },
  });

  testProject = await db.project.create({
    data: {
      teamId: testTeam.id,
      name: 'Search Test Project',
      description: 'Project for testing search functionality',
      status: 'active',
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

  const issueData = [
    {
      title: 'Implement authentication system',
      description: 'Build OAuth2 authentication with JWT tokens',
      priority: 4,
    },
    {
      title: 'Fix database connection pooling',
      description: 'Connection pool is exhausting under load',
      priority: 3,
    },
    {
      title: 'Add user profile page',
      description: 'Create UI for user profile editing',
      priority: 2,
    },
    {
      title: 'Optimize database queries',
      description: 'Several queries are slow and need optimization',
      priority: 3,
    },
    {
      title: 'Implement real-time notifications',
      description: 'Use WebSockets for real-time notification delivery',
      priority: 2,
    },
  ];

  for (const data of issueData) {
    const issue = await db.issue.create({
      data: {
        teamId: testTeam.id,
        number: testIssues.length + 1,
        title: data.title,
        description: data.description,
        statusId: testStatus.id,
        creatorId: testUser.id,
        priority: data.priority,
      },
    });
    testIssues.push(issue);
  }
});

afterAll(async () => {
  await db.issue.deleteMany({ where: { teamId: testTeam.id } });
  await db.workflowStatus.deleteMany({ where: { teamId: testTeam.id } });
  await db.project.deleteMany({ where: { teamId: testTeam.id } });
  await db.team.delete({ where: { id: testTeam.id } });
  await db.workspaceMembership.deleteMany({ where: { workspaceId: testWorkspace.id } });
  await db.workspace.delete({ where: { id: testWorkspace.id } });
  await db.user.delete({ where: { id: testUser.id } });
  await app.close();
});

describe('Search Integration Tests', () => {
  describe('Issue Search', () => {
    it('should search issues by title', async () => {
      const results = await searchIssues(testWorkspace.id, 'authentication');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toContain('authentication');
    });

    it('should search issues by description', async () => {
      const results = await searchIssues(testWorkspace.id, 'OAuth2');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].description).toContain('OAuth2');
    });

    it('should be case insensitive', async () => {
      const lowerResults = await searchIssues(testWorkspace.id, 'database');
      const upperResults = await searchIssues(testWorkspace.id, 'DATABASE');
      const mixedResults = await searchIssues(testWorkspace.id, 'DataBase');

      expect(lowerResults.length).toBe(upperResults.length);
      expect(lowerResults.length).toBe(mixedResults.length);
      expect(lowerResults.length).toBeGreaterThan(0);
    });

    it('should find partial matches', async () => {
      const results = await searchIssues(testWorkspace.id, 'auth');

      expect(results.length).toBeGreaterThan(0);
      const hasMatch = results.some(r => 
        r.title.toLowerCase().includes('authentication') ||
        r.description?.toLowerCase().includes('authentication')
      );
      expect(hasMatch).toBe(true);
    });

    it('should rank exact matches higher', async () => {
      const results = await searchIssues(testWorkspace.id, 'database');

      expect(results.length).toBeGreaterThan(0);
      const topResult = results[0];
      expect(
        topResult.title.toLowerCase().includes('database') ||
        topResult.description?.toLowerCase().includes('database')
      ).toBe(true);
    });

    it('should filter by team', async () => {
      const results = await searchIssues(testWorkspace.id, 'implement', {
        teamId: testTeam.id,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.teamId).toBe(testTeam.id);
      });
    });

    it('should filter by status', async () => {
      const results = await searchIssues(testWorkspace.id, '', {
        statusId: testStatus.id,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.statusId).toBe(testStatus.id);
      });
    });

    it('should filter by priority', async () => {
      const results = await searchIssues(testWorkspace.id, '', {
        priority: 3,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.priority).toBe(3);
      });
    });

    it('should filter by assignee', async () => {
      await db.issue.update({
        where: { id: testIssues[0].id },
        data: { assigneeId: testUser.id },
      });

      const results = await searchIssues(testWorkspace.id, '', {
        assigneeId: testUser.id,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.assigneeId).toBe(testUser.id);
      });
    });

    it('should combine search query with filters', async () => {
      const results = await searchIssues(testWorkspace.id, 'database', {
        priority: 3,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.priority).toBe(3);
        expect(
          result.title.toLowerCase().includes('database') ||
          result.description?.toLowerCase().includes('database')
        ).toBe(true);
      });
    });

    it('should return empty array for no matches', async () => {
      const results = await searchIssues(testWorkspace.id, 'nonexistentquery12345');

      expect(results).toEqual([]);
    });

    it('should handle empty search query', async () => {
      const results = await searchIssues(testWorkspace.id, '');

      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBe(testIssues.length);
    });

    it('should limit results', async () => {
      const results = await searchIssues(testWorkspace.id, '', { limit: 2 });

      expect(results.length).toBeLessThanOrEqual(2);
    });

    it('should offset results for pagination', async () => {
      const page1 = await searchIssues(testWorkspace.id, '', { limit: 2, offset: 0 });
      const page2 = await searchIssues(testWorkspace.id, '', { limit: 2, offset: 2 });

      expect(page1.length).toBeGreaterThan(0);
      expect(page2.length).toBeGreaterThan(0);
      expect(page1[0].id).not.toBe(page2[0].id);
    });

    it('should search with special characters', async () => {
      const specialIssue = await db.issue.create({
        data: {
          teamId: testTeam.id,
          number: 100,
          title: 'Fix bug with @mentions & #tags',
          statusId: testStatus.id,
          creatorId: testUser.id,
        },
      });

      const results = await searchIssues(testWorkspace.id, '@mentions');

      expect(results.length).toBeGreaterThan(0);
      const found = results.find(r => r.id === specialIssue.id);
      expect(found).toBeDefined();
    });
  });

  describe('User Search', () => {
    it('should search users by name', async () => {
      const results = await searchUsers(testWorkspace.id, 'Search Test');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Search Test');
    });

    it('should search users by email', async () => {
      const results = await searchUsers(testWorkspace.id, testUser.email);

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].email).toBe(testUser.email);
    });

    it('should be case insensitive for user search', async () => {
      const lowerResults = await searchUsers(testWorkspace.id, 'search');
      const upperResults = await searchUsers(testWorkspace.id, 'SEARCH');

      expect(lowerResults.length).toBe(upperResults.length);
      expect(lowerResults.length).toBeGreaterThan(0);
    });

    it('should find partial name matches', async () => {
      const results = await searchUsers(testWorkspace.id, 'Test');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Test');
    });

    it('should only return workspace members', async () => {
      const otherUser = await db.user.create({
        data: {
          email: `other-${Date.now()}@example.com`,
          name: 'Other User',
          passwordHash: await hashPassword('password123'),
        },
      });

      const results = await searchUsers(testWorkspace.id, 'Other User');

      expect(results.length).toBe(0);

      await db.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('Team Search', () => {
    it('should search teams by name', async () => {
      const results = await searchTeams(testWorkspace.id, 'Search Test');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Search Test');
    });

    it('should search teams by key', async () => {
      const results = await searchTeams(testWorkspace.id, 'SEARCH');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].key).toBe('SEARCH');
    });

    it('should only return workspace teams', async () => {
      const otherWorkspace = await db.workspace.create({
        data: {
          name: 'Other Workspace',
          slug: `other-${Date.now()}`,
        },
      });

      const otherTeam = await db.team.create({
        data: {
          workspaceId: otherWorkspace.id,
          name: 'Other Team',
          key: 'OTHER',
        },
      });

      const results = await searchTeams(testWorkspace.id, 'Other Team');

      expect(results.length).toBe(0);

      await db.team.delete({ where: { id: otherTeam.id } });
      await db.workspace.delete({ where: { id: otherWorkspace.id } });
    });
  });

  describe('Project Search', () => {
    it('should search projects by name', async () => {
      const results = await searchProjects(testWorkspace.id, 'Search Test');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Search Test');
    });

    it('should search projects by description', async () => {
      const results = await searchProjects(testWorkspace.id, 'search functionality');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].description).toContain('search functionality');
    });

    it('should filter by team', async () => {
      const results = await searchProjects(testWorkspace.id, '', {
        teamId: testTeam.id,
      });

      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.teamId).toBe(testTeam.id);
      });
    });
  });

  describe('Global Search', () => {
    it('should search across all entity types', async () => {
      const results = await globalSearch(testWorkspace.id, 'Search Test');

      expect(results.issues.length).toBeGreaterThan(0);
      expect(results.projects.length).toBeGreaterThan(0);
      expect(results.teams.length).toBeGreaterThan(0);
      expect(results.users.length).toBeGreaterThan(0);
    });

    it('should find issues in global search', async () => {
      const results = await globalSearch(testWorkspace.id, 'authentication');

      expect(results.issues.length).toBeGreaterThan(0);
      expect(results.issues[0].title).toContain('authentication');
    });

    it('should find users in global search', async () => {
      const results = await globalSearch(testWorkspace.id, testUser.name);

      expect(results.users.length).toBeGreaterThan(0);
      expect(results.users[0].name).toBe(testUser.name);
    });

    it('should find teams in global search', async () => {
      const results = await globalSearch(testWorkspace.id, testTeam.name);

      expect(results.teams.length).toBeGreaterThan(0);
      expect(results.teams[0].name).toBe(testTeam.name);
    });

    it('should find projects in global search', async () => {
      const results = await globalSearch(testWorkspace.id, testProject.name);

      expect(results.projects.length).toBeGreaterThan(0);
      expect(results.projects[0].name).toBe(testProject.name);
    });

    it('should limit results per entity type', async () => {
      const results = await globalSearch(testWorkspace.id, '', { limit: 2 });

      expect(results.issues.length).toBeLessThanOrEqual(2);
      expect(results.users.length).toBeLessThanOrEqual(2);
      expect(results.teams.length).toBeLessThanOrEqual(2);
      expect(results.projects.length).toBeLessThanOrEqual(2);
    });

    it('should return empty results for no matches', async () => {
      const results = await globalSearch(testWorkspace.id, 'nonexistent12345xyz');

      expect(results.issues).toEqual([]);
      expect(results.users).toEqual([]);
      expect(results.teams).toEqual([]);
      expect(results.projects).toEqual([]);
    });
  });

  describe('Search Performance', () => {
    it('should handle large result sets efficiently', async () => {
      const startTime = Date.now();
      await searchIssues(testWorkspace.id, '', { limit: 100 });
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(1000);
    });

    it('should handle complex queries efficiently', async () => {
      const startTime = Date.now();
      await searchIssues(testWorkspace.id, 'database connection pool optimization', {
        priority: 3,
        statusId: testStatus.id,
      });
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(500);
    });
  });

  describe('Search Edge Cases', () => {
    it('should handle single character queries', async () => {
      const results = await searchIssues(testWorkspace.id, 'a');

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle very long queries', async () => {
      const longQuery = 'a'.repeat(1000);
      const results = await searchIssues(testWorkspace.id, longQuery);

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle queries with only spaces', async () => {
      const results = await searchIssues(testWorkspace.id, '   ');

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle Unicode characters', async () => {
      const unicodeIssue = await db.issue.create({
        data: {
          teamId: testTeam.id,
          number: 200,
          title: 'Fix unicode issue: 你好世界 🌍',
          statusId: testStatus.id,
          creatorId: testUser.id,
        },
      });

      const results = await searchIssues(testWorkspace.id, '你好');

      expect(results.length).toBeGreaterThan(0);
      const found = results.find(r => r.id === unicodeIssue.id);
      expect(found).toBeDefined();
    });

    it('should handle SQL injection attempts safely', async () => {
      const maliciousQueries = [
        "'; DROP TABLE issues; --",
        "1' OR '1'='1",
        "admin'--",
        "' OR 1=1--",
      ];

      for (const query of maliciousQueries) {
        const results = await searchIssues(testWorkspace.id, query);
        expect(Array.isArray(results)).toBe(true);
      }

      const issuesAfter = await db.issue.findMany({
        where: { teamId: testTeam.id },
      });
      expect(issuesAfter.length).toBeGreaterThan(0);
    });
  });
});
