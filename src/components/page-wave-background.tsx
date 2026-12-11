import React from "react";

export function PageWaveBackground() {
  return (
    <div className="absolute -top-6 -right-12 w-[340px] h-[520px] pointer-events-none z-0">
      <svg
        viewBox="0 0 340 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
      >
        {/* Main Organic Soft Wave Swoosh */}
        <path
          d="M340 60 C260 100, 110 190, 70 300 C30 400, 80 470, 180 520 L340 520 Z"
          fill="url(#wave-swoosh-grad-shared)"
        />
        {/* Secondary Layered Wave with Subtle Depth */}
        <path
          d="M340 130 C275 165, 145 240, 115 330 C85 410, 125 475, 230 520 L340 520 Z"
          fill="url(#wave-accent-grad-shared)"
        />
        <defs>
          <linearGradient id="wave-swoosh-grad-shared" x1="320" y1="60" x2="60" y2="420" gradientUnits="userSpaceOnUse">
            <stop stopColor="#bbf7d0" stopOpacity="0.65" />
            <stop offset="0.45" stopColor="#d9f99d" stopOpacity="0.5" />
            <stop offset="0.85" stopColor="#a7f3d0" stopOpacity="0.25" />
            <stop offset="1" stopColor="#f0fdf4" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wave-accent-grad-shared" x1="340" y1="130" x2="115" y2="420" gradientUnits="userSpaceOnUse">
            <stop stopColor="#86efac" stopOpacity="0.35" />
            <stop offset="0.6" stopColor="#bef264" stopOpacity="0.25" />
            <stop offset="1" stopColor="#dcfce7" stopOpacity="0.05" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

