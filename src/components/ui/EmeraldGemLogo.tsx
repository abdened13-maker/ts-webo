import React, {useState} from 'react';

interface EmeraldGemLogoProps {
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-11 w-11 rounded-2xl',
  lg: 'h-16 w-16 rounded-2xl',
};

export const EmeraldGemLogo: React.FC<EmeraldGemLogoProps> = ({
  size = 'md',
  alt = 'TS Webo',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`living-emerald-gem overflow-hidden border border-emerald-400/55 bg-[#07080a] flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/src/assets/images/emerald_gem_logo_1796404807771.jpg"
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-105"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="h-4/5 w-4/5 drop-shadow-[0_0_10px_rgba(16,185,129,0.75)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="emeraldFacetA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d1fe17" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id="emeraldFacetB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#065f46" />
            </linearGradient>
          </defs>
          <polygon points="32,6 56,22 50,52 32,58 14,52 8,22" fill="url(#emeraldFacetA)" />
          <polygon points="32,6 44,24 32,58 20,24" fill="url(#emeraldFacetB)" opacity="0.82" />
          <polygon points="8,22 20,24 32,6" fill="#a7f3d0" opacity="0.45" />
          <polygon points="56,22 44,24 32,6" fill="#d1fe17" opacity="0.42" />
          <polygon points="20,24 44,24 32,38" fill="#ecfccb" opacity="0.32" />
        </svg>
      )}
    </div>
  );
};
