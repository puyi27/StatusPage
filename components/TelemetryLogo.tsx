import React from 'react';

interface TelemetryLogoProps {
  className?: string;
  isLightMode?: boolean;
}

/**
 * TelemetryLogo (PulseHub)
 * 
 * Premium, white-label, responsive brand logo for the Telemetry Dashboard.
 * Renders a glowing hexagonal pulse wave icon and sleek, modern typography.
 * Automatically adapts text color based on the dashboard's light/dark mode state.
 */
export function TelemetryLogo({ className = "h-12 w-auto", isLightMode = false }: TelemetryLogoProps) {
  return (
    <div className={`flex items-center gap-3 select-none transition-all duration-300 ${className}`}>
      {/* Modern Hexagonal Telemetry Wave SVG */}
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto filter drop-shadow-[0_0_8px_rgba(6,182,212,0.15)]"
      >
        {/* Hexagonal Outer Border with Vibrant Cyan-Violet Gradient */}
        <path
          d="M24 4L41.32 14V34L24 44L6.68 34V14L24 4Z"
          stroke="url(#hexagonGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Inner Glowing Hexagon Core */}
        <path
          d="M24 8L37.86 16V32L24 40L10.14 32V16L24 8Z"
          fill="url(#coreGrad)"
          opacity="0.08"
        />

        {/* Pulse / Telemetry Sine Wave symbolizing active heartbeats */}
        <path
          d="M12 24H18.5L21.5 13L26.5 35L29.5 21L31.5 24H36"
          stroke="url(#pulseGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Definition of gradients */}
        <defs>
          <linearGradient id="hexagonGrad" x1="6.68" y1="4" x2="41.32" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" /> {/* Premium Violet */}
            <stop offset="50%" stopColor="#06B6D4" /> {/* Cyan */}
            <stop offset="100%" stopColor="#10B981" /> {/* Emerald */}
          </linearGradient>
          <linearGradient id="coreGrad" x1="10.14" y1="8" x2="37.86" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pulseGrad" x1="12" y1="24" x2="36" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="50%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </svg>

      {/* Sleek Sans-Serif Corporate Typography */}
      <div className="flex flex-col justify-center leading-none">
        <span className={`text-[19px] font-black tracking-[-0.03em] font-sans uppercase transition-colors duration-500 ${
          isLightMode ? 'text-zinc-900' : 'text-white'
        }`}>
          Pulse<span className="font-extrabold text-cyan-500 ml-0.5">Hub</span>
        </span>
        <span className="text-[7.5px] font-black tracking-[0.45em] text-zinc-500 uppercase mt-1 pl-[1px]">
          Uptime Engine
        </span>
      </div>
    </div>
  );
}
export default TelemetryLogo;
