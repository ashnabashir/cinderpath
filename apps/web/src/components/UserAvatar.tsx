import { extractInitials } from '../lib/utils';

interface UserAvatarProps {
  user: {
    name: string;
    avatar: string | null;
  };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function UserAvatar({ user, size = 'md', className = '' }: UserAvatarProps) {
  const sizeClasses = {
    sm: 'h-6 w-6 text-xs',
    md: 'h-8 w-8 text-sm',
    lg: 'h-12 w-12 text-base',
  };

  if (user.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name}
        className={`rounded-full ${sizeClasses[size]} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center rounded-full bg-ember-coral text-white font-semibold ${sizeClasses[size]} ${className}`}
    >
      {extractInitials(user.name)}
    </div>
  );
}
