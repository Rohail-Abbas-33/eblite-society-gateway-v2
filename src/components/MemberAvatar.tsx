import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

export interface MemberAvatarProps {
  src?: string | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'executive' | 'organizer' | 'open' | 'member';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MemberAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

const ICON_SIZES: Record<NonNullable<MemberAvatarProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
  xl: 'w-8 h-8',
};

function computeInitials(name?: string): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'EB';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  src,
  name,
  size = 'md',
  variant = 'member',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size];
  const iconClass = ICON_SIZES[size];

  if (variant === 'open') {
    return (
      <div
        aria-hidden="true"
        className={`${sizeClass} rounded-full shrink-0 flex items-center justify-center bg-slate-100/90 dark:bg-[#0F1D3A]/85 border border-dashed border-slate-300 dark:border-white/20 text-slate-400 dark:text-slate-500 ${className}`}
      >
        <User className={iconClass} />
      </div>
    );
  }

  const frameClass =
    variant === 'executive'
      ? 'p-[2px] bg-gradient-to-tr from-[#D4AF37] via-[#E5C67E] to-[#3B82F6] shadow-[0_0_16px_rgba(212,175,55,0.28)]'
      : variant === 'organizer'
        ? 'p-[2px] bg-gradient-to-tr from-[#2563EB] via-[#60A5FA] to-[#D4AF37]/80 shadow-sm'
        : 'p-[1.5px] bg-gradient-to-tr from-slate-300 to-[#D4AF37]/60 dark:from-white/25 dark:to-[#E5C67E]/60';

  const fallbackBg =
    variant === 'executive'
      ? 'bg-gradient-to-br from-[#0F1D3A] to-[#050B18] text-[#E5C67E]'
      : variant === 'organizer'
        ? 'bg-gradient-to-br from-[#13264D] to-[#071124] text-blue-200'
        : 'bg-slate-800 dark:bg-[#0F1D3A] text-white';

  const validSrc = Boolean(src && src.trim().length > 0 && !imgFailed);
  const initials = computeInitials(name);

  return (
    <div className={`${sizeClass} rounded-full shrink-0 ${frameClass} ${className}`}>
      <div
        className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center ${fallbackBg} ring-1 ring-white/20 dark:ring-[#050B18]`}
      >
        {validSrc ? (
          <img
            src={src!}
            alt={name ? `${name} profile picture` : 'Member profile picture'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-display font-bold tracking-tight select-none leading-none">
            {initials}
          </span>
        )}
      </div>
    </div>
  );
};
