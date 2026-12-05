import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Precision-crafted studio SVG icon for Cover Banner Upload
 */
export const CoverUploadStudioIcon: React.FC<IconProps> = ({className = 'h-4 w-4'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="2.75"
      y="4.25"
      width="18.5"
      height="15.5"
      rx="4"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path
      d="M4.2 15.6L8.4 11.4a1.6 1.6 0 0 1 2.26 0l2.15 2.15a1.5 1.5 0 0 0 2.12 0l1.45-1.45a1.5 1.5 0 0 1 2.12 0l1.3 1.3"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8.5" cy="8.75" r="1.4" className="fill-[#E6C200] dark:fill-[#F5D900]" />
    <path
      d="M16.5 8.5V4.5m0 0-1.75 1.75M16.5 4.5l1.75 1.75"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Precision optical aperture & camera shutter icon for Avatar Upload / Camera
 */
export const AvatarCameraStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4.5 8.5a2.5 2.5 0 0 1 2.5-2.5h1.35a1.5 1.5 0 0 0 1.25-.67l.55-.83A1.5 1.5 0 0 1 11.4 3.8h1.2a1.5 1.5 0 0 1 1.25.7l.55.83a1.5 1.5 0 0 0 1.25.67H17a2.5 2.5 0 0 1 2.5 2.5v8.25A2.75 2.75 0 0 1 16.75 19.5H7.25A2.75 2.75 0 0 1 4.5 16.75V8.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle
      cx="12"
      cy="12.5"
      r="3.6"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.75"
    />
    <circle cx="12" cy="12.5" r="1.35" className="fill-[#E6C200] dark:fill-[#F5D900]" />
    <circle cx="16.6" cy="8.75" r="0.85" fill="currentColor" />
  </svg>
);

/**
 * Architectural device photo transfer icon
 */
export const DevicePhotoStudioIcon: React.FC<IconProps> = ({className = 'h-4 w-4'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M12 14.5V4.75m0 0-3.25 3.25M12 4.75l3.25 3.25"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4.5 13.75v3.25A2.75 2.75 0 0 0 7.25 19.75h9.5a2.75 2.75 0 0 0 2.75-2.75v-3.25"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <path
      d="M8 16.75h8"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Geometric identity card icon for Profile Information
 */
export const ProfileIdentityStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="3"
      y="4.5"
      width="18"
      height="15"
      rx="3.75"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <circle cx="9.25" cy="10.75" r="2.25" className="stroke-[#E6C200] dark:stroke-[#F5D900]" strokeWidth="1.75" />
    <path
      d="M6.25 16.25c.65-1.5 1.75-2.25 3-2.25s2.35.75 3 2.25"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    <path
      d="M14.5 9.75h3.5M14.5 13.25h2.5"
      className="stroke-current"
      strokeOpacity="0.65"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Orbital meridian sphere icon for Language Cycle Button
 */
export const LanguageOrbitStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
    <ellipse cx="12" cy="12" rx="3.9" ry="8.5" className="stroke-[#E6C200] dark:stroke-[#F5D900]" strokeWidth="1.55" />
    <path
      d="M4.2 9.25h15.6M4.2 14.75h15.6"
      stroke="currentColor"
      strokeOpacity="0.65"
      strokeWidth="1.45"
      strokeLinecap="round"
    />
    <circle cx="18.2" cy="6.4" r="1.4" className="fill-[#E6C200] dark:fill-[#F5D900]" />
  </svg>
);

/**
 * Cryptographic shield-key icon for Security & Password
 */
export const SecurityShieldStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M12 3.25 5.25 6.1v5.65c0 4.55 2.88 8.35 6.75 9.5 3.87-1.15 6.75-4.95 6.75-9.5V6.1L12 3.25Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11" r="2.1" className="stroke-[#E6C200] dark:stroke-[#F5D900]" strokeWidth="1.75" />
    <path
      d="M12 13.1v2.9"
      className="stroke-[#E6C200] dark:stroke-[#F5D900]"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Kinetic portal exit icon for Sign Out
 */
export const SignOutStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M10.75 4.5H7.25A2.75 2.75 0 0 0 4.5 7.25v9.5a2.75 2.75 0 0 0 2.75 2.75h3.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M9.5 12h10m0 0-3.25-3.25M19.5 12l-3.25 3.25"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="12" r="1.1" fill="currentColor" opacity="0.55" />
  </svg>
);

/**
 * Precision console sliders icon for Platform Settings (Teachers)
 */
export const PlatformConsoleStudioIcon: React.FC<IconProps> = ({className = 'h-5 w-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15"
      stroke="currentColor"
      strokeOpacity="0.45"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    <circle cx="9" cy="7.5" r="2.1" className="fill-[#FFFFFF] dark:fill-[#171717] stroke-[#E6C200] dark:stroke-[#F5D900]" strokeWidth="1.8" />
    <circle cx="15.5" cy="12" r="2.1" className="fill-[#FFFFFF] dark:fill-[#171717] stroke-current" strokeWidth="1.8" />
    <circle cx="10.5" cy="16.5" r="2.1" className="fill-[#FFFFFF] dark:fill-[#171717] stroke-[#E6C200] dark:stroke-[#F5D900]" strokeWidth="1.8" />
  </svg>
);
