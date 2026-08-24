import React from "react";

interface SlothClawIconProps {
  className?: string;
  size?: number | string;
  fill?: string;
  strokeWidth?: number;
}

/**
 * SlothClawIcon - Precision top-view illustration of a 3-toed sloth claw / paw.
 * Features the signature long, curved, sharp triple-claw anatomy viewed from above.
 */
export function SlothClawIcon({
  className = "w-4 h-4",
  size,
  strokeWidth = 2,
}: SlothClawIconProps) {
  const style = size ? { width: size, height: size } : undefined;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      {/* Central Paw Pad / Base (Top-down view) */}
      <path
        d="M6 18.5C6 16.5 8 15 12 15C16 15 18 16.5 18 18.5C18 20.5 15.5 21.5 12 21.5C8.5 21.5 6 20.5 6 18.5Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      {/* Left Long Curved Claw */}
      <path
        d="M8.5 15C8 12 6.5 8 4 4.5C6.5 5.5 8.5 8.5 10 14"
        fill="currentColor"
        fillOpacity="0.25"
      />
      {/* Center Main Extended Curved Claw */}
      <path
        d="M11 15C11.5 10.5 11.5 6 12 2C12.5 6 12.5 10.5 13 15"
        fill="currentColor"
        fillOpacity="0.35"
      />
      {/* Right Long Curved Claw */}
      <path
        d="M14 14C15.5 8.5 17.5 5.5 20 4.5C17.5 8 16 12 15.5 15"
        fill="currentColor"
        fillOpacity="0.25"
      />
      {/* Claw Top Ridge Knuckle Details */}
      <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
      <circle cx="12" cy="15" r="1" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
    </svg>
  );
}

export default SlothClawIcon;
