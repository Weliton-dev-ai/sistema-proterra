import React from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  size = 40,
}) => {
  const frameStroke = variant === 'dark' ? '#10B981' : '#0F2A1E';
  const contourStroke = variant === 'dark' ? '#D4AF37' : '#B48A1E';
  const fillBg = variant === 'dark' ? '#0F1F18' : '#F4F7F5';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="41"
        height="41"
        rx="8"
        fill={fillBg}
        stroke={frameStroke}
        strokeWidth="1.5"
      />
      {/* Topographic boundary polygon */}
      <polygon
        points="22,8 34,15 31,32 13,34 10,18"
        stroke={frameStroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Geodesic inner contour & meridian */}
      <path
        d="M14 26C17.5 22 20.5 24.5 24 20C27 16.2 29.5 17.5 31 19"
        stroke={contourStroke}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="22" cy="8" r="1.8" fill={contourStroke} />
      <circle cx="34" cy="15" r="1.5" fill={frameStroke} />
      <circle cx="13" cy="34" r="1.5" fill={frameStroke} />
      <path
        d="M22 14V30M16 22H28"
        stroke={frameStroke}
        strokeOpacity="0.45"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
};
