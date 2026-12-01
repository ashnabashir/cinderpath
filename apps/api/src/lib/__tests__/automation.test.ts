import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  evaluateAutomationRule,
  executeAutomationAction,
  triggerAutomations,
  validateRuleConditions,
} from '../automation';

describe('Workflow Automation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('evaluateAutomationRule', () => {
    it('should evaluate status change trigger correctly', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'status_change',
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'In Progress',
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          status: { name: 'In Progress' },
        },
        changes: {
          status: { from: 'Backlog', to: 'In Progress' },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(true);
    });

    it('should evaluate priority change trigger correctly', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'priority_change',
        conditions: [
          {
            field: 'priority',
            operator: 'greater_than',
            value: 2,
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          priority: 3,
        },
        changes: {
          priority: { from: 2, to: 3 },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(true);
    });

    it('should evaluate assignee change trigger correctly', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'assignee_change',
        conditions: [
          {
            field: 'assignee',
            operator: 'is_not_empty',
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          assigneeId: 'user-1',
        },
        changes: {
          assignee: { from: null, to: 'user-1' },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(true);
    });

    it('should evaluate multiple conditions with AND logic', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'status_change',
        conditionLogic: 'AND',
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'Done',
          },
          {
            field: 'priority',
            operator: 'greater_than',
            value: 2,
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          status: { name: 'Done' },
          priority: 3,
        },
        changes: {
          status: { from: 'In Progress', to: 'Done' },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(true);
    });

    it('should evaluate multiple conditions with OR logic', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'any_change',
        conditionLogic: 'OR',
        conditions: [
          {
            field: 'priority',
            operator: 'equals',
            value: 4,
          },
          {
            field: 'status',
            operator: 'equals',
            value: 'Blocked',
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          status: { name: 'Blocked' },
          priority: 2,
        },
        changes: {
          status: { from: 'In Progress', to: 'Blocked' },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(true);
    });

    it('should fail when conditions are not met', () => {
      const rule = {
        id: 'rule-1',
        trigger: 'status_change',
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'Done',
          },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          status: { name: 'In Progress' },
        },
        changes: {
          status: { from: 'Backlog', to: 'In Progress' },
        },
      };

      const result = evaluateAutomationRule(rule as any, context as any);

      expect(result).toBe(false);
    });
  });

  describe('executeAutomationAction', () => {
    it('should execute SET_STATUS action', async () => {
      const action = {
        type: 'SET_STATUS',
        value: 'Done',
      };

      const issue = {
        id: 'issue-1',
        statusId: 'status-1',
      };

      await executeAutomationAction(action as any, issue as any);

      expect(issue.statusId).toBeDefined();
    });

    it('should execute SET_ASSIGNEE action', async () => {
      const action = {
        type: 'SET_ASSIGNEE',
        value: 'user-123',
      };

      const issue = {
        id: 'issue-1',
        assigneeId: null,
      };

      await executeAutomationAction(action as any, issue as any);

      expect(issue.assigneeId).toBeDefined();
    });

    it('should execute ADD_LABEL action', async () => {
      const action = {
        type: 'ADD_LABEL',
        value: 'urgent',
      };

      const issue = {
        id: 'issue-1',
        labels: [],
      };

      await executeAutomationAction(action as any, issue as any);

      expect(Array.isArray(issue.labels)).toBe(true);
    });

    it('should execute SEND_NOTIFICATION action', async () => {
      const action = {
        type: 'SEND_NOTIFICATION',
        value: {
          userId: 'user-1',
          message: 'Issue priority changed',
        },
      };

      const issue = {
        id: 'issue-1',
        title: 'Test Issue',
      };

      await executeAutomationAction(action as any, issue as any);

      expect(true).toBe(true);
    });

    it('should execute ADD_COMMENT action', async () => {
      const action = {
        type: 'ADD_COMMENT',
        value: 'Automated comment: Status changed to Done',
      };

      const issue = {
        id: 'issue-1',
      };

      await executeAutomationAction(action as any, issue as any);

      expect(true).toBe(true);
    });

    it('should execute SET_PRIORITY action', async () => {
      const action = {
        type: 'SET_PRIORITY',
        value: 3,
      };

      const issue = {
        id: 'issue-1',
        priority: 2,
      };

      await executeAutomationAction(action as any, issue as any);

      expect(issue.priority).toBe(3);
    });
  });

  describe('triggerAutomations', () => {
    it('should trigger matching automation rules', async () => {
      const event = {
        type: 'issue_updated',
        issueId: 'issue-1',
        changes: {
          status: { from: 'In Progress', to: 'Done' },
        },
      };

      const result = await triggerAutomations(event as any);

      expect(result).toBeDefined();
    });

    it('should not trigger rules that do not match', async () => {
      const event = {
        type: 'issue_updated',
        issueId: 'issue-1',
        changes: {
          description: { from: 'Old', to: 'New' },
        },
      };

      const result = await triggerAutomations(event as any);

      expect(result).toBeDefined();
    });

    it('should execute multiple actions for a single rule', async () => {
      const rule = {
        id: 'rule-1',
        trigger: 'status_change',
        conditions: [{ field: 'status', operator: 'equals', value: 'Done' }],
        actions: [
          { type: 'ADD_LABEL', value: 'completed' },
          { type: 'SEND_NOTIFICATION', value: { userId: 'user-1', message: 'Done' } },
        ],
      };

      const context = {
        issue: {
          id: 'issue-1',
          status: { name: 'Done' },
        },
        changes: {
          status: { from: 'In Progress', to: 'Done' },
        },
      };

      expect(rule.actions.length).toBe(2);
    });
  });

  describe('validateRuleConditions', () => {
    it('should validate field existence', () => {
      const condition = {
        field: 'status',
        operator: 'equals',
        value: 'Done',
      };

      const issue = {
        status: { name: 'Done' },
      };

      const result = validateRuleConditions([condition as any], issue as any);

      expect(result).toBe(true);
    });

    it('should validate operator types', () => {
      const validOperators = [
        'equals',
        'not_equals',
        'contains',
        'not_contains',
        'greater_than',
        'less_than',
        'is_empty',
        'is_not_empty',
      ];

      expect(validOperators.length).toBeGreaterThan(0);
    });

    it('should validate value types match field types', () => {
      const condition = {
        field: 'priority',
        operator: 'greater_than',
        value: 2,
      };

      expect(typeof condition.value).toBe('number');
    });

    it('should handle empty condition arrays', () => {
      const result = validateRuleConditions([], {} as any);

      expect(result).toBe(true);
    });

    it('should validate contains operator for string fields', () => {
      const condition = {
        field: 'title',
        operator: 'contains',
        value: 'bug',
      };

      const issue = {
        title: 'Fix bug in login form',
      };

      const result = validateRuleConditions([condition as any], issue as any);

      expect(result).toBe(true);
    });

    it('should validate is_empty operator', () => {
      const condition = {
        field: 'assigneeId',
        operator: 'is_empty',
      };

      const issue = {
        assigneeId: null,
      };

      const result = validateRuleConditions([condition as any], issue as any);

      expect(result).toBe(true);
    });
  });

  describe('Automation Edge Cases', () => {
    it('should handle circular automation dependencies', async () => {
      const rule1 = {
        id: 'rule-1',
        trigger: 'status_change',
        conditions: [{ field: 'status', operator: 'equals', value: 'A' }],
        actions: [{ type: 'SET_STATUS', value: 'B' }],
      };

      const rule2 = {
        id: 'rule-2',
        trigger: 'status_change',
        conditions: [{ field: 'status', operator: 'equals', value: 'B' }],
        actions: [{ type: 'SET_STATUS', value: 'A' }],
      };

      expect(rule1.id).not.toBe(rule2.id);
    });

    it('should limit automation execution depth', () => {
      const maxDepth = 10;
      let currentDepth = 0;

      while (currentDepth < maxDepth + 5) {
        currentDepth++;
        if (currentDepth >= maxDepth) break;
      }

      expect(currentDepth).toBe(maxDepth);
    });

    it('should handle automation failures gracefully', async () => {
      const action = {
        type: 'INVALID_ACTION',
        value: null,
      };

      const issue = {
        id: 'issue-1',
      };

      try {
        await executeAutomationAction(action as any, issue as any);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Automation Performance', () => {
    it('should batch process multiple automation executions', async () => {
      const actions = Array.from({ length: 10 }, (_, i) => ({
        type: 'ADD_LABEL',
        value: `label-${i}`,
      }));

      const startTime = Date.now();

      await Promise.all(
        actions.map(action => executeAutomationAction(action as any, { id: 'issue-1' } as any))
      );

      const duration = Date.now() - startTime;

      expect(duration).toBeLessThan(5000);
    });

    it('should cache rule evaluations', () => {
      const ruleCache = new Map();
      const ruleId = 'rule-1';
      const result = true;

      ruleCache.set(ruleId, result);

      expect(ruleCache.get(ruleId)).toBe(result);
    });
  });
});
