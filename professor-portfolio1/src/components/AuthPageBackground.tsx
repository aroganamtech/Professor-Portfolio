import React, { useState } from 'react';

interface AuthPageBackgroundProps {
  children: React.ReactNode;
  className?: string;
  fullScreen?: boolean;
}

export const AuthPageBackground: React.FC<AuthPageBackgroundProps> = ({
  children,
  className = '',
  fullScreen = false
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative w-full ${fullScreen ? 'min-h-screen' : 'min-h-[calc(100vh-80px)]'} overflow-x-hidden bg-gradient-to-br from-[#EFE6F7] via-[#F7F2FC] to-white flex flex-col justify-center ${className}`}
    >
      {/* Full-bleed responsive WEBP background image */}
      {!imgFailed && (
        <picture aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <source media="(max-width: 767px)" srcSet="/assets/extracted/auth_bg_mobile.webp" />
          <img
            src="/assets/extracted/auth_bg_desktop.webp"
            alt=""
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        </picture>
      )}

      {/* White overlay so photo stays soft/bright and dark text stays readable */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.72)' }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Centered content */}
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
};
