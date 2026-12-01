import { useState } from 'react';
import { Button } from '@cinderpath/ui';

interface BulkActionsModalProps {
  selectedCount: number;
  onClose: () => void;
  onApply: (action: string, params: Record<string, unknown>) => Promise<void>;
  statuses: Array<{ id: string; name: string; type: string }>;
  users: Array<{ id: string; name: string; email: string }>;
  projects: Array<{ id: string; name: string }>;
  cycles: Array<{ id: string; name: string }>;
  labels: Array<{ id: string; name: string; color: string }>;
}

export function BulkActionsModal({
  selectedCount,
  onClose,
  onApply,
  statuses,
  users,
  projects,
  cycles,
  labels,
}: BulkActionsModalProps) {
  const [action, setAction] = useState<string>('updateStatus');
  const [params, setParams] = useState<Record<string, unknown>>({});
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ processed: number; failed: number } | null>(null);

  const handleApply = async () => {
    if (!validateParams()) {
      setError('Please fill in all required fields');
      return;
    }

    setApplying(true);
    setError(null);
    setResult(null);

    try {
      const response = await onApply(action, params);
      
      if (response && typeof response === 'object' && 'processedCount' in response) {
        setResult({
          processed: (response as any).processedCount,
          failed: (response as any).failedCount,
        });
      }

      if (!result || result.failed === 0) {
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply bulk action');
    } finally {
      setApplying(false);
    }
  };

  const validateParams = (): boolean => {
    switch (action) {
      case 'updateStatus':
        return !!params.statusId;
      case 'updateAssignee':
        return true;
      case 'updatePriority':
        return typeof params.priority === 'number';
      case 'addLabels':
      case 'removeLabels':
        return Array.isArray(params.labelIds) && params.labelIds.length > 0;
      case 'moveToCycle':
        return true;
      case 'delete':
      case 'archive':
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Bulk Actions
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {selectedCount} issue{selectedCount !== 1 ? 's' : ''} selected
          </p>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Action
            </label>
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setParams({});
                setError(null);
                setResult(null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ember-coral-500 focus:border-transparent"
            >
              <option value="updateStatus">Update Status</option>
              <option value="updateAssignee">Update Assignee</option>
              <option value="updatePriority">Update Priority</option>
              <option value="addLabels">Add Labels</option>
              <option value="removeLabels">Remove Labels</option>
              <option value="moveToCycle">Move to Cycle</option>
              <option value="archive">Archive</option>
              <option value="delete">Delete</option>
            </select>
          </div>

          {action === 'updateStatus' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Status
              </label>
              <select
                value={params.statusId as string || ''}
                onChange={(e) => setParams({ statusId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ember-coral-500 focus:border-transparent"
              >
                <option value="">Select status...</option>
                {statuses.map(status => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {action === 'updateAssignee' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Assignee
              </label>
              <select
                value={params.assigneeId as string || ''}
                onChange={(e) => setParams({ assigneeId: e.target.value || null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ember-coral-500 focus:border-transparent"
              >
                <option value="">Unassigned</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {action === 'updatePriority' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Priority
              </label>
              <select
                value={params.priority as number || 0}
                onChange={(e) => setParams({ priority: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ember-coral-500 focus:border-transparent"
              >
                <option value={0}>None</option>
                <option value={1}>Low</option>
                <option value={2}>Medium</option>
                <option value={3}>High</option>
                <option value={4}>Urgent</option>
              </select>
            </div>
          )}

          {(action === 'addLabels' || action === 'removeLabels') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Labels
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-2">
                {labels.map(label => (
                  <label key={label.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(params.labelIds as string[] || []).includes(label.id)}
                      onChange={(e) => {
                        const current = (params.labelIds as string[] || []);
                        if (e.target.checked) {
                          setParams({ labelIds: [...current, label.id] });
                        } else {
                          setParams({ labelIds: current.filter(id => id !== label.id) });
                        }
                      }}
                      className="rounded border-gray-300 text-ember-coral-600 focus:ring-ember-coral-500"
                    />
                    <span
                      className="inline-block w-3 h-3 rounded-full"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="text-sm text-gray-700">{label.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {action === 'moveToCycle' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cycle
              </label>
              <select
                value={params.cycleId as string || ''}
                onChange={(e) => setParams({ cycleId: e.target.value || null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ember-coral-500 focus:border-transparent"
              >
                <option value="">No cycle</option>
                {cycles.map(cycle => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {action === 'delete' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Warning
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>
                      This will permanently delete {selectedCount} issue{selectedCount !== 1 ? 's' : ''}.
                      This action cannot be undone.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {action === 'archive' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-700">
                Archived issues will be hidden from active views but can be restored later.
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {result && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm text-green-700">
                Successfully processed {result.processed} issue{result.processed !== 1 ? 's' : ''}.
                {result.failed > 0 && ` ${result.failed} failed.`}
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <Button
            onClick={onClose}
            disabled={applying}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            onClick={handleApply}
            disabled={applying || !validateParams()}
            variant={action === 'delete' ? 'danger' : 'primary'}
          >
            {applying ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Applying...
              </>
            ) : (
              `Apply to ${selectedCount} issue${selectedCount !== 1 ? 's' : ''}`
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function IssueMultiSelect({
  issues,
  selected,
  onSelectionChange,
}: {
  issues: Array<{ id: string; identifier: string; title: string }>;
  selected: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
}) {
  const handleSelectAll = () => {
    if (selected.size === issues.length) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(issues.map(i => i.id)));
    }
  };

  const handleToggle = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    onSelectionChange(newSelected);
  };

  const isAllSelected = issues.length > 0 && selected.size === issues.length;
  const isSomeSelected = selected.size > 0 && selected.size < issues.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2 p-2 border-b border-gray-200">
        <input
          type="checkbox"
          checked={isAllSelected}
          ref={input => {
            if (input) {
              input.indeterminate = isSomeSelected;
            }
          }}
          onChange={handleSelectAll}
          className="rounded border-gray-300 text-ember-coral-600 focus:ring-ember-coral-500"
        />
        <span className="text-sm font-medium text-gray-700">
          {selected.size > 0
            ? `${selected.size} selected`
            : 'Select all'
          }
        </span>
      </div>

      <div className="space-y-1">
        {issues.map(issue => (
          <div
            key={issue.id}
            className={`
              flex items-center space-x-2 p-2 rounded-lg cursor-pointer
              transition-colors
              ${selected.has(issue.id)
                ? 'bg-ember-coral-50 border border-ember-coral-200'
                : 'hover:bg-gray-50'
              }
            `}
            onClick={() => handleToggle(issue.id)}
          >
            <input
              type="checkbox"
              checked={selected.has(issue.id)}
              onChange={() => {}}
              className="rounded border-gray-300 text-ember-coral-600 focus:ring-ember-coral-500"
            />
            <span className="text-sm font-mono text-gray-500">
              {issue.identifier}
            </span>
            <span className="text-sm text-gray-900 flex-1 truncate">
              {issue.title}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
