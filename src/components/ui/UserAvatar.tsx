import { useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md';
}

function getInitials(name?: string | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function UserAvatar({ src, name, size = 'md' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ? `Avatar: ${name}` : 'User avatar'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-[2px] border border-[#454545] object-cover shrink-0 bg-[#2C2D32]`}
      />
    );
  }

  return (
    <div
      aria-label={name ? `Avatar: ${name}` : 'User avatar'}
      className={`${sizeClass} rounded-[2px] border border-[#454545] bg-[#2C2D32] text-[#C6FF00] font-semibold flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
