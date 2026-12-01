import { Badge } from '@cinderpath/ui';

interface StatusBadgeProps {
  status: {
    name: string;
    type: string;
  };
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const getVariant = (type: string) => {
    switch (type) {
      case 'completed':
        return 'success';
      case 'started':
        return 'info';
      case 'canceled':
        return 'danger';
      default:
        return 'default';
    }
  };

  return <Badge variant={getVariant(status.type)}>{status.name}</Badge>;
}
