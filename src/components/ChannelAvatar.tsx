import { useState } from 'react';

interface ChannelAvatarProps {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  name?: string;
  avatarUrl?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChannelAvatarProps['size']>, string> = {
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

export function ChannelAvatar({ initials, color, size = 'md', name, avatarUrl }: ChannelAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name ? `Canal ${name}` : 'Avatar de canal'}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full shrink-0 object-cover bg-[#252525] select-none`}
      />
    );
  }

  return (
    <div
      aria-label={name ? `Canal ${name}` : 'Avatar de canal'}
      className={`${SIZE_CLASSES[size]} rounded-full shrink-0 flex items-center justify-center font-bold text-white select-none tracking-tight`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}
