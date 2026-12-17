import React from 'react';

interface LogoProps {
  className?: string;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  onClick,
  size = 'md',
  showText = true,
}) => {
  const containerSizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-20 h-20 sm:w-24 sm:h-24',
    hero: 'w-[140px] h-[140px]',
  }[size];

  const iconSrc = {
    sm: '/assets/brand/logo-64.png',
    md: '/assets/brand/logo-192.png',
    lg: '/assets/brand/logo-192.png',
    hero: '/assets/brand/logo-512.png',
  }[size];

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-[19px] sm:text-[20px]',
    lg: 'text-2xl',
    hero: 'text-3xl',
  }[size];

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-3 cursor-pointer select-none group ${className}`}
    >
      {/* Brand Logo */}
      <div className={`animated-logo-container ${containerSizeClasses} shrink-0`}>
        <img
          src={iconSrc}
          alt="Professor Portfolio Logo"
          className="animated-logo w-full h-full object-contain"
        />
      </div>

      {/* Brand Text: Professor / Portfolio */}
      {showText && (
        <div className="flex flex-col leading-tight">
          <span
            className={`${textSizeClasses} font-black tracking-tight text-[#403047] leading-none transition-colors group-hover:text-[#403047]`}
          >
            Professor
          </span>
          <span
            className={`${textSizeClasses} font-extrabold tracking-tight bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] bg-clip-text text-transparent leading-none transition-all group-hover:brightness-110`}
          >
            Portfolio
          </span>
        </div>
      )}
    </div>
  );
};
