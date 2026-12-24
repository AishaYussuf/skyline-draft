import React from 'react';
import { Champion, DamageType, Role } from '../types/draft';

interface RoleIconProps {
  role: Role;
  size?: number;
}

export const RoleIcon: React.FC<RoleIconProps> = ({ role, size = 16 }) => {
  switch (role) {
    case 'TOP':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 4h14v3H7v11H4V4zm10 10h6v6h-6v-6z"
            fill="currentColor"
          />
        </svg>
      );
    case 'JUNGLE':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2c-1.5 4.2-4 7.4-4 11.2 0 2.5 1.8 4.8 4 5.8 2.2-1 4-3.3 4-5.8C16 9.4 13.5 6.2 12 2zm-5.5 8.5C4.5 12 3.5 14.3 4 17c1.6.2 3.2-.5 4.2-1.8-.8-1.4-1.3-3-1.7-4.7zm11 0c-.4 1.7-.9 3.3-1.7 4.7 1 1.3 2.6 2 4.2 1.8.5-2.7-.5-5-2.5-6.5z"
            fill="currentColor"
          />
        </svg>
      );
    case 'MID':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 17.5L17.5 4H20v2.5L6.5 20H4v-2.5zM4 4h6v2H6v4H4V4zm14 10h2v6h-6v-2h4v-4z"
            fill="currentColor"
          />
        </svg>
      );
    case 'BOT':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M20 20H6v-3h11V6h3v14zM4 4h6v6H4V4z"
            fill="currentColor"
          />
        </svg>
      );
    case 'SUPPORT':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3l7 3v5c0 4.6-3 8.7-7 10-4-1.3-7-5.4-7-10V6l7-3zm0 4.2L8.5 9v2.2c0 2.7 1.4 5.2 3.5 6.3 2.1-1.1 3.5-3.6 3.5-6.3V9L12 7.2z"
            fill="currentColor"
          />
        </svg>
      );
  }
};

export function formatDamageLabel(type: DamageType): string {
  switch (type) {
    case 'AD':
      return 'AD';
    case 'AP':
      return 'AP';
    case 'HYBRID':
      return 'HYB';
    case 'UTILITY':
      return 'UTL';
  }
}

export const ChampionEmblem: React.FC<{ champion: Champion; compact?: boolean }> = ({
  champion,
  compact = false,
}) => {
  const initials = champion.name
    .replace(/[^A-Za-z ]/g, '')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={`champ-emblem dmg-${champion.damageType.toLowerCase()}${compact ? ' compact' : ''}`}
      aria-hidden="true"
    >
      <span className="champ-emblem-initials">{initials}</span>
    </span>
  );
};
