import { Card, CardContent } from '@cinderpath/ui';
import { type ReactNode } from 'react';

interface MetricCardProps {
  value: string | number;
  label: string;
  subtitle?: string;
  icon?: ReactNode;
  valueColor?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function MetricCard({
  value,
  label,
  subtitle,
  icon,
  valueColor = 'text-text-primary',
  trend,
}: MetricCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className={`text-3xl font-bold ${valueColor}`}>{value}</div>
            <div className="mt-1 text-sm text-text-tertiary">{label}</div>
            {subtitle && (
              <div className="mt-2 text-xs text-text-secondary">{subtitle}</div>
            )}
            {trend && (
              <div
                className={`mt-2 text-xs ${
                  trend.isPositive ? 'text-mint-accent' : 'text-red-500'
                }`}
              >
                {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
              </div>
            )}
          </div>
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ember-coral/10 text-ember-coral">
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
