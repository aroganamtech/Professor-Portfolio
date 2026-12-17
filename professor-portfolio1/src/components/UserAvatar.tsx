import React, { useState, useEffect } from 'react';

interface UserAvatarProps {
  src?: string;
  name: string;
  alt?: string;
  className?: string;
  textClassName?: string;
}

const SHARED_PLACEHOLDER_PATTERNS = [
  '1534528741775-53994a69daeb',
  'prof_academic_portrait.jpg',
  'meena_circle_avatar.png',
  'prof_meena.jpg'
];

export function isValidCustomPhoto(src?: string): src is string {
  if (!src || !src.trim()) return false;
  return !SHARED_PLACEHOLDER_PATTERNS.some((p) => src.includes(p));
}

export function getInitials(name: string): string {
  const cleaned = (name || '').replace(/^(dr\.?|prof\.?)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  alt,
  className = 'w-10 h-10 rounded-full',
  textClassName = 'text-xs'
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!failed && isValidCustomPhoto(src)) {
    return (
      <img
        src={src}
        alt={alt || `Portrait of ${name}`}
        onError={() => setFailed(true)}
        className={`${className} object-cover object-top`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt || `Initials for ${name}`}
      className={`${className} bg-[#54258A] text-white font-bold flex items-center justify-center select-none shrink-0 ${textClassName}`}
    >
      {getInitials(name)}
    </div>
  );
};
