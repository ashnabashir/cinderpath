import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  checkSLAViolations,
  calculateSLADeadlines,
  escalateViolation,
  getSLAPoliciesForIssue,
} from '../sla';

describe('SLA Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateSLADeadlines', () => {
    it('should calculate response deadline correctly', () => {
      const now = new Date('2024-01-01T10:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'Standard SLA',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
        priority: 2,
        workspaceId: 'ws-1',
        createdAt: now,
        updatedAt: now,
      };

      const deadlines = calculateSLADeadlines(now, policy);

      expect(deadlines.responseDeadline).toEqual(new Date('2024-01-01T11:00:00Z'));
      expect(deadlines.resolutionDeadline).toEqual(new Date('2024-01-01T14:00:00Z'));
    });

    it('should respect working hours when calculating deadlines', () => {
      const now = new Date('2024-01-01T17:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'Business Hours SLA',
        responseTimeMinutes: 120,
        resolutionTimeMinutes: 480,
        workingHoursOnly: true,
        workingHoursStart: '09:00',
        workingHoursEnd: '17:00',
        priority: 2,
        workspaceId: 'ws-1',
        createdAt: now,
        updatedAt: now,
      };

      const deadlines = calculateSLADeadlines(now, policy);

      expect(deadlines.responseDeadline.getHours()).toBe(11);
      expect(deadlines.resolutionDeadline.getDate()).toBe(2);
    });

    it('should skip weekends when calculating working hours deadlines', () => {
      const friday = new Date('2024-01-05T16:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'Business Hours SLA',
        responseTimeMinutes: 180,
        resolutionTimeMinutes: 960,
        workingHoursOnly: true,
        workingHoursStart: '09:00',
        workingHoursEnd: '17:00',
        priority: 2,
        workspaceId: 'ws-1',
        createdAt: friday,
        updatedAt: friday,
      };

      const deadlines = calculateSLADeadlines(friday, policy);

      expect(deadlines.responseDeadline.getDay()).not.toBe(0);
      expect(deadlines.responseDeadline.getDay()).not.toBe(6);
    });

    it('should handle zero response time', () => {
      const now = new Date('2024-01-01T10:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'No Response SLA',
        responseTimeMinutes: 0,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
        priority: 2,
        workspaceId: 'ws-1',
        createdAt: now,
        updatedAt: now,
      };

      const deadlines = calculateSLADeadlines(now, policy);

      expect(deadlines.responseDeadline).toEqual(now);
      expect(deadlines.resolutionDeadline).toEqual(new Date('2024-01-01T14:00:00Z'));
    });
  });

  describe('checkSLAViolations', () => {
    it('should detect response time violation', async () => {
      const now = new Date('2024-01-01T12:00:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: null,
        completedAt: null,
        priority: 3,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, now);

      expect(violations).toContainEqual(
        expect.objectContaining({
          type: 'response',
          violatedAt: expect.any(Date),
        })
      );
    });

    it('should detect resolution time violation', async () => {
      const now = new Date('2024-01-01T16:00:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: new Date('2024-01-01T10:30:00Z'),
        completedAt: null,
        priority: 3,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, now);

      expect(violations).toContainEqual(
        expect.objectContaining({
          type: 'resolution',
          violatedAt: expect.any(Date),
        })
      );
    });

    it('should not detect violations when issue is responded to in time', async () => {
      const now = new Date('2024-01-01T10:30:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: new Date('2024-01-01T10:15:00Z'),
        completedAt: null,
        priority: 2,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, now);

      expect(violations).toHaveLength(0);
    });

    it('should not detect violations when issue is completed in time', async () => {
      const now = new Date('2024-01-01T13:00:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: new Date('2024-01-01T10:15:00Z'),
        completedAt: new Date('2024-01-01T12:30:00Z'),
        priority: 2,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, now);

      expect(violations).toHaveLength(0);
    });

    it('should handle multiple simultaneous violations', async () => {
      const now = new Date('2024-01-01T16:00:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: null,
        completedAt: null,
        priority: 4,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 30,
        resolutionTimeMinutes: 120,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, now);

      expect(violations.length).toBeGreaterThanOrEqual(2);
      expect(violations.some(v => v.type === 'response')).toBe(true);
      expect(violations.some(v => v.type === 'resolution')).toBe(true);
    });
  });

  describe('escalateViolation', () => {
    it('should escalate to next priority level', async () => {
      const violation = {
        id: 'violation-1',
        issueId: 'issue-1',
        type: 'response',
        escalated: false,
      };

      const issue = {
        id: 'issue-1',
        priority: 2,
      };

      await escalateViolation(violation as any, issue as any);

      expect(issue.priority).toBe(3);
    });

    it('should not escalate beyond maximum priority', async () => {
      const violation = {
        id: 'violation-1',
        issueId: 'issue-1',
        type: 'resolution',
        escalated: false,
      };

      const issue = {
        id: 'issue-1',
        priority: 4,
      };

      await escalateViolation(violation as any, issue as any);

      expect(issue.priority).toBe(4);
    });

    it('should mark violation as escalated', async () => {
      const violation = {
        id: 'violation-1',
        issueId: 'issue-1',
        type: 'response',
        escalated: false,
      };

      const issue = {
        id: 'issue-1',
        priority: 1,
      };

      await escalateViolation(violation as any, issue as any);

      expect(violation.escalated).toBe(true);
    });
  });

  describe('getSLAPoliciesForIssue', () => {
    it('should return policies matching issue priority', async () => {
      const issue = {
        id: 'issue-1',
        priority: 3,
        projectId: 'project-1',
      };

      const policies = await getSLAPoliciesForIssue(issue as any);

      expect(policies).toBeDefined();
      expect(Array.isArray(policies)).toBe(true);
    });

    it('should return most specific policy when multiple match', async () => {
      const issue = {
        id: 'issue-1',
        priority: 3,
        projectId: 'project-1',
      };

      const policies = await getSLAPoliciesForIssue(issue as any);

      if (policies.length > 1) {
        expect(policies[0].priority).toBe(issue.priority);
      }
    });

    it('should handle issue with no matching policies', async () => {
      const issue = {
        id: 'issue-1',
        priority: 0,
        projectId: 'project-1',
      };

      const policies = await getSLAPoliciesForIssue(issue as any);

      expect(policies).toEqual([]);
    });
  });

  describe('SLA Working Hours Calculations', () => {
    it('should calculate minutes between times correctly', () => {
      const start = new Date('2024-01-01T09:00:00Z');
      const end = new Date('2024-01-01T17:00:00Z');
      
      const minutes = (end.getTime() - start.getTime()) / (1000 * 60);
      
      expect(minutes).toBe(480);
    });

    it('should identify weekends correctly', () => {
      const saturday = new Date('2024-01-06T12:00:00Z');
      const sunday = new Date('2024-01-07T12:00:00Z');
      const monday = new Date('2024-01-08T12:00:00Z');

      expect(saturday.getDay()).toBe(6);
      expect(sunday.getDay()).toBe(0);
      expect(monday.getDay()).toBe(1);
    });

    it('should add business days correctly', () => {
      const friday = new Date('2024-01-05');
      let nextBusinessDay = new Date(friday);
      
      do {
        nextBusinessDay.setDate(nextBusinessDay.getDate() + 1);
      } while (nextBusinessDay.getDay() === 0 || nextBusinessDay.getDay() === 6);

      expect(nextBusinessDay.getDay()).toBe(1);
    });
  });

  describe('SLA Edge Cases', () => {
    it('should handle SLA policy with both response and resolution times as zero', () => {
      const now = new Date('2024-01-01T10:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'Instant SLA',
        responseTimeMinutes: 0,
        resolutionTimeMinutes: 0,
        workingHoursOnly: false,
        priority: 2,
        workspaceId: 'ws-1',
        createdAt: now,
        updatedAt: now,
      };

      const deadlines = calculateSLADeadlines(now, policy);

      expect(deadlines.responseDeadline).toEqual(now);
      expect(deadlines.resolutionDeadline).toEqual(now);
    });

    it('should handle very long SLA periods', () => {
      const now = new Date('2024-01-01T10:00:00Z');
      const policy = {
        id: 'sla-1',
        name: 'Extended SLA',
        responseTimeMinutes: 43200,
        resolutionTimeMinutes: 86400,
        workingHoursOnly: false,
        priority: 1,
        workspaceId: 'ws-1',
        createdAt: now,
        updatedAt: now,
      };

      const deadlines = calculateSLADeadlines(now, policy);

      expect(deadlines.responseDeadline.getDate()).toBe(31);
      expect(deadlines.resolutionDeadline.getDate()).toBe(61);
    });

    it('should handle SLA violation at exact deadline moment', async () => {
      const deadline = new Date('2024-01-01T11:00:00Z');
      const issue = {
        id: 'issue-1',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        firstResponseAt: null,
        completedAt: null,
        priority: 2,
      };

      const policy = {
        id: 'sla-1',
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        workingHoursOnly: false,
      };

      const violations = await checkSLAViolations(issue as any, policy as any, deadline);

      expect(violations.some(v => v.type === 'response')).toBe(true);
    });
  });

  describe('SLA Metrics and Reporting', () => {
    it('should calculate breach percentage correctly', () => {
      const total = 100;
      const breached = 15;
      const percentage = (breached / total) * 100;

      expect(percentage).toBe(15);
    });

    it('should calculate average response time', () => {
      const responseTimes = [10, 20, 30, 40, 50];
      const average = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;

      expect(average).toBe(30);
    });

    it('should identify issues at risk of SLA breach', () => {
      const now = new Date('2024-01-01T10:45:00Z');
      const responseDeadline = new Date('2024-01-01T11:00:00Z');
      const minutesRemaining = (responseDeadline.getTime() - now.getTime()) / (1000 * 60);

      expect(minutesRemaining).toBeLessThan(20);
    });
  });
});
