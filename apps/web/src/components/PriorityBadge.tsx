import { Badge } from '@cinderpath/ui';
import { PRIORITY_LABELS } from '@cinderpath/domain';

interface PriorityBadgeProps {
  priority: 0 | 1 | 2 | 3 | 4;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const getVariant = (p: number) => {
    if (p === 4) return 'danger';
    if (p === 3) return 'warning';
    return 'default';
  };

  if (priority === 0) return null;

  return <Badge variant={getVariant(priority)}>{PRIORITY_LABELS[priority]}</Badge>;
}
