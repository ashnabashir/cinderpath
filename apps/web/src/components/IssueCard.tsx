import { Link } from 'react-router-dom';
import { Badge } from '@cinderpath/ui';
import { PRIORITY_LABELS } from '@cinderpath/domain';
import { extractInitials } from '../lib/utils';

interface IssueCardProps {
  issue: {
    id: string;
    title: string;
    number: number;
    priority: 0 | 1 | 2 | 3 | 4;
    team: { key: string; name: string };
    status: { name: string; type: string };
    assignee: { name: string; avatar: string | null } | null;
    _count?: { comments: number };
  };
  showTeam?: boolean;
  onClick?: () => void;
}

export function IssueCard({ issue, showTeam = false, onClick }: IssueCardProps) {
  const content = (
    <div className="block rounded-lg border border-border bg-surface-elevated p-4 transition-colors hover:bg-surface-hover">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-text-tertiary">
              {issue.team.key}-{issue.number}
            </span>
            {showTeam && (
              <span className="text-xs text-text-tertiary">• {issue.team.name}</span>
            )}
            <Badge variant="default">{issue.status.name}</Badge>
            {issue.priority >= 3 && (
              <Badge variant="danger">{PRIORITY_LABELS[issue.priority]}</Badge>
            )}
          </div>
          <h3 className="mt-2 text-base font-medium text-text-primary line-clamp-2">
            {issue.title}
          </h3>
          <div className="mt-3 flex items-center gap-4 text-sm text-text-tertiary">
            {issue.assignee ? (
              <div className="flex items-center gap-2">
                {issue.assignee.avatar ? (
                  <img
                    src={issue.assignee.avatar}
                    alt={issue.assignee.name}
                    className="h-5 w-5 rounded-full"
                  />
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-ember-coral text-white text-xs">
                    {extractInitials(issue.assignee.name)}
                  </div>
                )}
                <span>{issue.assignee.name}</span>
              </div>
            ) : (
              <span>Unassigned</span>
            )}
            {issue._count && issue._count.comments > 0 && (
              <span>• {issue._count.comments} comments</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button onClick={onClick} className="w-full text-left">
        {content}
      </button>
    );
  }

  return <Link to={`/issues/${issue.id}`}>{content}</Link>;
}
