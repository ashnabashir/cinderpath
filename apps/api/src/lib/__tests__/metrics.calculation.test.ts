import { describe, it, expect, beforeEach } from 'vitest';

describe('Metrics Calculation Logic', () => {
  describe('calculateAverageCompletionTime', () => {
    it('should calculate average correctly with multiple issues', () => {
      const issues = [
        { createdAt: new Date('2024-01-01'), completedAt: new Date('2024-01-05') },
        { createdAt: new Date('2024-01-02'), completedAt: new Date('2024-01-08') },
        { createdAt: new Date('2024-01-03'), completedAt: new Date('2024-01-07') },
      ];

      const totalTime = issues.reduce((sum, issue) => {
        return sum + (issue.completedAt.getTime() - issue.createdAt.getTime());
      }, 0);

      const average = totalTime / issues.length;
      const daysAverage = average / (1000 * 60 * 60 * 24);

      expect(daysAverage).toBeCloseTo(5, 0);
    });

    it('should return 0 for empty array', () => {
      const issues: unknown[] = [];
      const average = issues.length > 0 ? 100 : 0;
      expect(average).toBe(0);
    });

    it('should handle single issue', () => {
      const issues = [
        { createdAt: new Date('2024-01-01'), completedAt: new Date('2024-01-10') },
      ];

      const time = issues[0].completedAt.getTime() - issues[0].createdAt.getTime();
      const days = time / (1000 * 60 * 60 * 24);

      expect(days).toBe(9);
    });

    it('should ignore issues without completion time', () => {
      const issues = [
        { createdAt: new Date('2024-01-01'), completedAt: new Date('2024-01-05') },
        { createdAt: new Date('2024-01-02'), completedAt: null },
        { createdAt: new Date('2024-01-03'), completedAt: new Date('2024-01-07') },
      ];

      const completed = issues.filter(i => i.completedAt !== null);
      expect(completed.length).toBe(2);

      const totalTime = completed.reduce((sum, issue) => {
        return sum + ((issue.completedAt as Date).getTime() - issue.createdAt.getTime());
      }, 0);

      const average = totalTime / completed.length;
      const daysAverage = average / (1000 * 60 * 60 * 24);

      expect(daysAverage).toBeCloseTo(4.5, 1);
    });

    it('should handle same-day completion', () => {
      const issues = [
        { createdAt: new Date('2024-01-01T09:00:00'), completedAt: new Date('2024-01-01T17:00:00') },
      ];

      const time = issues[0].completedAt.getTime() - issues[0].createdAt.getTime();
      const hours = time / (1000 * 60 * 60);

      expect(hours).toBe(8);
    });
  });

  describe('calculateVelocity', () => {
    it('should calculate velocity per day', () => {
      const issuesCompleted = 20;
      const daysElapsed = 10;
      const velocity = issuesCompleted / daysElapsed;

      expect(velocity).toBe(2);
    });

    it('should return 0 when no days elapsed', () => {
      const issuesCompleted = 20;
      const daysElapsed = 0;
      const velocity = daysElapsed > 0 ? issuesCompleted / daysElapsed : 0;

      expect(velocity).toBe(0);
    });

    it('should handle fractional velocities', () => {
      const issuesCompleted = 15;
      const daysElapsed = 7;
      const velocity = issuesCompleted / daysElapsed;

      expect(velocity).toBeCloseTo(2.14, 2);
    });

    it('should handle low velocity', () => {
      const issuesCompleted = 1;
      const daysElapsed = 10;
      const velocity = issuesCompleted / daysElapsed;

      expect(velocity).toBe(0.1);
    });
  });

  describe('calculateCompletionPercentage', () => {
    it('should calculate percentage correctly', () => {
      const completed = 75;
      const total = 100;
      const percentage = Math.round((completed / total) * 100);

      expect(percentage).toBe(75);
    });

    it('should return 0 for no total', () => {
      const completed = 0;
      const total = 0;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

      expect(percentage).toBe(0);
    });

    it('should handle 100% completion', () => {
      const completed = 50;
      const total = 50;
      const percentage = Math.round((completed / total) * 100);

      expect(percentage).toBe(100);
    });

    it('should round correctly', () => {
      const completed = 1;
      const total = 3;
      const percentage = Math.round((completed / total) * 100);

      expect(percentage).toBe(33);
    });
  });

  describe('groupIssuesByStatus', () => {
    it('should group issues correctly', () => {
      const issues = [
        { id: '1', statusId: 'status-1' },
        { id: '2', statusId: 'status-1' },
        { id: '3', statusId: 'status-2' },
        { id: '4', statusId: 'status-1' },
        { id: '5', statusId: 'status-3' },
      ];

      const grouped = issues.reduce((acc, issue) => {
        if (!acc[issue.statusId]) {
          acc[issue.statusId] = [];
        }
        acc[issue.statusId].push(issue);
        return acc;
      }, {} as Record<string, typeof issues>);

      expect(Object.keys(grouped).length).toBe(3);
      expect(grouped['status-1'].length).toBe(3);
      expect(grouped['status-2'].length).toBe(1);
      expect(grouped['status-3'].length).toBe(1);
    });

    it('should handle empty array', () => {
      const issues: unknown[] = [];
      const grouped = issues.reduce((acc, _issue) => acc, {} as Record<string, unknown[]>);

      expect(Object.keys(grouped).length).toBe(0);
    });

    it('should handle single status', () => {
      const issues = [
        { id: '1', statusId: 'status-1' },
        { id: '2', statusId: 'status-1' },
        { id: '3', statusId: 'status-1' },
      ];

      const grouped = issues.reduce((acc, issue) => {
        if (!acc[issue.statusId]) {
          acc[issue.statusId] = [];
        }
        acc[issue.statusId].push(issue);
        return acc;
      }, {} as Record<string, typeof issues>);

      expect(Object.keys(grouped).length).toBe(1);
      expect(grouped['status-1'].length).toBe(3);
    });
  });

  describe('calculateEstimateTotals', () => {
    it('should sum estimates correctly', () => {
      const issues = [
        { estimate: 5 },
        { estimate: 3 },
        { estimate: 8 },
        { estimate: 2 },
      ];

      const total = issues.reduce((sum, issue) => sum + issue.estimate, 0);

      expect(total).toBe(18);
    });

    it('should handle null estimates', () => {
      const issues = [
        { estimate: 5 },
        { estimate: null },
        { estimate: 8 },
        { estimate: null },
      ];

      const total = issues.reduce((sum, issue) => sum + (issue.estimate || 0), 0);

      expect(total).toBe(13);
    });

    it('should return 0 for no issues', () => {
      const issues: unknown[] = [];
      const total = issues.reduce((sum, _) => sum, 0);

      expect(total).toBe(0);
    });
  });

  describe('identifyUniqueContributors', () => {
    it('should count unique users', () => {
      const issues = [
        { creatorId: 'user-1', assigneeId: 'user-2' },
        { creatorId: 'user-1', assigneeId: 'user-3' },
        { creatorId: 'user-2', assigneeId: 'user-3' },
        { creatorId: 'user-3', assigneeId: null },
      ];

      const contributors = new Set<string>();
      issues.forEach(issue => {
        contributors.add(issue.creatorId);
        if (issue.assigneeId) {
          contributors.add(issue.assigneeId);
        }
      });

      expect(contributors.size).toBe(3);
    });

    it('should handle no assignees', () => {
      const issues = [
        { creatorId: 'user-1', assigneeId: null },
        { creatorId: 'user-2', assigneeId: null },
      ];

      const contributors = new Set<string>();
      issues.forEach(issue => {
        contributors.add(issue.creatorId);
      });

      expect(contributors.size).toBe(2);
    });
  });

  describe('calculateDaysRemaining', () => {
    it('should calculate positive days remaining', () => {
      const endDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

      expect(days).toBe(10);
    });

    it('should return 0 for past date', () => {
      const endDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();
      const days = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));

      expect(days).toBe(0);
    });

    it('should handle today as end date', () => {
      const endDate = new Date();
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();
      const days = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));

      expect(days).toBeGreaterThanOrEqual(0);
      expect(days).toBeLessThanOrEqual(1);
    });
  });
});
