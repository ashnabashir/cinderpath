interface TeamBadgeProps {
  team: {
    name: string;
    key: string;
  };
}

export function TeamBadge({ team }: TeamBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-surface-elevated px-2 py-1 text-xs font-medium text-text-primary">
      <span className="font-semibold">{team.key}</span>
      <span className="text-text-tertiary">•</span>
      <span>{team.name}</span>
    </span>
  );
}
