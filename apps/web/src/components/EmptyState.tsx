import { type ReactNode } from 'react';
import { Button } from '@cinderpath/ui';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  children?: ReactNode;
}

export function EmptyState({ icon, title, description, action, children }: EmptyStateProps) {
  return (
    <div className="flex min-h-[400px] items-center justify-center rounded-lg border border-border bg-surface-elevated topographic-lines">
      <div className="max-w-md px-6 py-12 text-center">
        {icon && <div className="mb-4 text-6xl">{icon}</div>}
        <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
        <p className="mt-2 text-sm text-text-secondary">{description}</p>
        {action && (
          <Button className="mt-6" onClick={action.onClick}>
            {action.label}
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
