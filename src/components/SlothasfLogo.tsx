import React from "react";

interface SlothasfLogoProps {
  className?: string;
  size?: number | string;
  showText?: boolean;
  variant?: "full" | "icon" | "badge";
}

/**
 * SlothasfSleepingIcon - Vector replication of the sleeping sloth with Z Z snoring marks
 * from the official Slothasf AI logo.
 */
export function SlothasfSleepingIcon({
  className = "w-6 h-6",
  size,
}: {
  className?: string;
  size?: number | string;
}) {
  const style = size ? { width: size, height: size } : undefined;

  return (
    <svg
      viewBox="0 0 100 70"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
    >
      {/* Floating Z Z Sleep marks */}
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* First small Z */}
        <path d="M22 24 H30 L23 31 H31" />
        {/* Second larger Z */}
        <path d="M33 12 H43 L34 22 H44" />
      </g>

      {/* Main Sloth Body Outline */}
      <path
        d="M28 54 H82 C85 54 88 51 88 48 V45 C88 34 79 24 68 24 C58 24 50 30 46 36"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Front sleeping arm & paw extending right with claws */}
      <path
        d="M48 44 H78 C80 44 82 46 82 49 C82 51.5 80 54 78 54"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Claw ridges on paw tip */}
      <path d="M88 43 H92" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M88 47 H93" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M88 51 H92" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />

      {/* Sloth Head Contour */}
      <circle
        cx="28"
        cy="44"
        r="14"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Sloth Face Mask (Eye Patches) */}
      <path
        d="M17 40 C17 37 20 35 24 37 C27 38.5 28 42 28 44"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M39 40 C39 37 36 35 32 37 C29 38.5 28 42 28 44"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Sleepy Eyes */}
      <path
        d="M20 42 C22 41 24 41 25 43"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M36 42 C34 41 32 41 31 43"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Nose & Smile */}
      <path
        d="M26 46 H30 L28 48 Z"
        fill="currentColor"
      />
      <path
        d="M25 50 C27 52 29 52 31 50"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Sloth back contour detail */}
      <path
        d="M71 36 V44"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * SlothasfFullLogo - Complete brand mark including organic "Slothasf", "AI",
 * and the sleeping sloth illustration on the navy-indigo backdrop.
 */
export function SlothasfLogo({
  className = "",
  showText = true,
}: SlothasfLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {showText && (
        <div className="flex flex-col items-start select-none">
          <span
            className="font-black tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400"
            style={{
              fontFamily:
                "'Caveat', 'Segoe Print', 'Comic Sans MS', 'Inter', -apple-system, sans-serif",
              fontSize: "1.45rem",
              letterSpacing: "-0.02em",
              transform: "rotate(-2deg)",
              display: "inline-block",
            }}
          >
            Slothasf
          </span>
          <span
            className="font-black text-white leading-none self-center"
            style={{
              fontFamily:
                "'Caveat', 'Segoe Print', 'Comic Sans MS', 'Inter', -apple-system, sans-serif",
              fontSize: "1.05rem",
              letterSpacing: "0.05em",
              marginTop: "-2px",
            }}
          >
            AI
          </span>
        </div>
      )}

      {/* Sleeping Sloth Icon */}
      <div className="w-10 h-7 text-white flex-shrink-0">
        <SlothasfSleepingIcon className="w-full h-full text-white drop-shadow-sm" />
      </div>
    </div>
  );
}

export default SlothasfLogo;
