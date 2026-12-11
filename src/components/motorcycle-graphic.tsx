"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface MotorcycleGraphicProps {
  type?: string;
  imageUrl?: string;
  alt?: string;
  className?: string;
}

export function MotorcycleGraphic({
  type = "matic",
  imageUrl,
  alt = "Motorcycle",
  className,
}: MotorcycleGraphicProps) {
  // If user uploaded a custom photo, display it nicely
  if (imageUrl) {
    return (
      <div className={cn("relative overflow-hidden rounded-2xl w-full h-full flex items-center justify-center bg-slate-900/5", className)}>
        <Image
          src={imageUrl}
          alt={alt}
          fill
          className="object-cover transition-transform duration-150 hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  // Modern minimalist SVG silhouette renders
  return (
    <div
      className={cn(
        "relative w-full h-full flex items-center justify-center p-3 select-none overflow-hidden",
        className
      )}
    >
      {/* Subtle modern background glow */}
      <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -left-4 -top-4 w-28 h-28 bg-sky-400/10 rounded-full blur-xl pointer-events-none" />

      {type === "sport" ? (
        <svg
          viewBox="0 0 320 180"
          className="w-full h-full max-h-[160px] object-contain drop-shadow-md text-slate-800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Wheels */}
          <circle cx="65" cy="125" r="36" stroke="currentColor" strokeWidth="6" className="text-slate-800" />
          <circle cx="65" cy="125" r="28" stroke="#3b82f6" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
          <circle cx="65" cy="125" r="14" fill="currentColor" className="text-slate-700" />
          <circle cx="65" cy="125" r="5" fill="#38bdf8" />

          <circle cx="255" cy="125" r="36" stroke="currentColor" strokeWidth="6" className="text-slate-800" />
          <circle cx="255" cy="125" r="28" stroke="#3b82f6" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
          <circle cx="255" cy="125" r="14" fill="currentColor" className="text-slate-700" />
          <circle cx="255" cy="125" r="5" fill="#38bdf8" />

          {/* Swingarm & Chain */}
          <path d="M65 125 L145 120 L160 135 L85 135 Z" fill="#64748b" opacity="0.5" />
          
          {/* Engine & Lower Fairing */}
          <path d="M125 110 L140 145 L200 145 L215 115 L180 95 Z" fill="#1e293b" />
          <rect x="135" y="115" width="45" height="18" rx="4" fill="#334155" />
          
          {/* Exhaust */}
          <path d="M140 135 L90 125 L65 110" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
          <rect x="75" y="105" width="40" height="12" rx="3" transform="rotate(-15 75 105)" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Main Frame & Tank - Sporty aerodynamic angle */}
          <path
            d="M95 105 L140 85 L185 70 L210 70 L235 90 L205 110 L140 110 Z"
            fill="url(#sport-grad)"
          />

          {/* Front Fairing & Windshield */}
          <path
            d="M210 70 L245 55 L260 70 L250 95 L225 90 Z"
            fill="#0284c7"
          />
          <path
            d="M235 60 L255 45 L265 60 L245 68 Z"
            fill="#38bdf8"
            opacity="0.8"
          />

          {/* Headlight glow accent */}
          <path d="M260 72 L275 75 L258 85 Z" fill="#38bdf8" />
          <line x1="275" y1="75" x2="310" y2="82" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" opacity="0.7" />

          {/* Front Fork */}
          <line x1="255" y1="125" x2="235" y2="70" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
          <line x1="250" y1="120" x2="232" y2="72" stroke="#cbd5e1" strokeWidth="2" />

          {/* Seat & Tail */}
          <path
            d="M135 85 L175 87 L185 80 L160 70 L110 75 Z"
            fill="#0f172a"
          />
          <path d="M110 75 L90 70 L80 75 L125 85 Z" fill="#0284c7" />

          {/* Sleek speed lines */}
          <line x1="20" y1="168" x2="300" y2="168" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="16 8" />

          <defs>
            <linearGradient id="sport-grad" x1="100" y1="70" x2="240" y2="110" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284c7" />
              <stop offset="0.6" stopColor="#0369a1" />
              <stop offset="1" stopColor="#0f172a" />
            </linearGradient>
          </defs>
        </svg>
      ) : type === "classic" ? (
        <svg
          viewBox="0 0 320 180"
          className="w-full h-full max-h-[160px] object-contain drop-shadow-md text-slate-800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Classic / Cafe Racer Silhouette */}
          <circle cx="65" cy="125" r="35" stroke="currentColor" strokeWidth="5" className="text-slate-800" />
          <circle cx="65" cy="125" r="12" fill="#475569" />
          <circle cx="255" cy="125" r="35" stroke="currentColor" strokeWidth="5" className="text-slate-800" />
          <circle cx="255" cy="125" r="12" fill="#475569" />
          {/* Spokes */}
          <line x1="65" y1="90" x2="65" y2="160" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="30" y1="125" x2="100" y2="125" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="255" y1="90" x2="255" y2="160" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="220" y1="125" x2="290" y2="125" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Engine block classic */}
          <rect x="135" y="105" width="45" height="35" rx="5" fill="#334155" />
          <line x1="140" y1="115" x2="175" y2="115" stroke="#94a3b8" strokeWidth="2" />
          <line x1="140" y1="123" x2="175" y2="123" stroke="#94a3b8" strokeWidth="2" />
          <line x1="140" y1="131" x2="175" y2="131" stroke="#94a3b8" strokeWidth="2" />

          {/* Teardrop Tank */}
          <path
            d="M150 82 C165 72, 210 72, 225 82 C225 96, 175 98, 150 82 Z"
            fill="#0ea5e9"
          />

          {/* Flat Classic Seat */}
          <rect x="100" y="80" width="55" height="12" rx="4" fill="#78350f" />

          {/* Front round headlight */}
          <circle cx="250" cy="78" r="9" fill="#fef08a" stroke="#475569" strokeWidth="2" />
          <line x1="255" y1="125" x2="242" y2="70" stroke="#64748b" strokeWidth="5" strokeLinecap="round" />

          {/* Exhaust straight pipe */}
          <path d="M160 135 L80 135" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />

          <line x1="20" y1="168" x2="300" y2="168" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="16 8" />
        </svg>
      ) : (
        /* Default: Modern Scooter / Matic (Vario, NMAX, Aerox, PCX style) */
        <svg
          viewBox="0 0 320 180"
          className="w-full h-full max-h-[160px] object-contain drop-shadow-md text-slate-800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Road / ground speed dash */}
          <line x1="20" y1="166" x2="300" y2="166" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="12 6" />

          {/* Rear Wheel (Scooter 14 inch) */}
          <circle cx="70" cy="126" r="34" stroke="#1e293b" strokeWidth="7" />
          <circle cx="70" cy="126" r="26" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" opacity="0.5" />
          <circle cx="70" cy="126" r="14" fill="#334155" />
          <circle cx="70" cy="126" r="4" fill="#38bdf8" />

          {/* Front Wheel */}
          <circle cx="250" cy="126" r="34" stroke="#1e293b" strokeWidth="7" />
          <circle cx="250" cy="126" r="26" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" opacity="0.5" />
          <circle cx="250" cy="126" r="14" fill="#334155" />
          <circle cx="250" cy="126" r="4" fill="#38bdf8" />

          {/* CVT Cover & Air Filter Box (Scooter rear) */}
          <rect x="70" y="116" width="60" height="20" rx="6" fill="#1e293b" />
          <rect x="85" y="104" width="38" height="14" rx="4" fill="#334155" />
          {/* Rear Shock Absorber */}
          <line x1="78" y1="120" x2="98" y2="88" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />

          {/* Scooter Footboard / Deck */}
          <path d="M130 130 L195 130 L190 115 L140 115 Z" fill="#0f172a" />
          <rect x="135" y="126" width="55" height="4" rx="2" fill="#475569" />

          {/* Rear Body & Tail */}
          <path
            d="M75 100 L115 80 L155 80 L140 115 L95 115 Z"
            fill="url(#matic-body)"
          />

          {/* Plush Scooter Ergonomic Seat */}
          <path
            d="M100 80 Q140 76 170 82 Q160 88 120 88 Z"
            fill="#1e293b"
          />
          <path d="M102 81 Q138 78 168 83" stroke="#64748b" strokeWidth="1.5" />

          {/* Front Apron / Bodywork (Sharp modern scooter lines) */}
          <path
            d="M190 115 L215 85 L245 72 L255 90 L230 115 L195 130 Z"
            fill="url(#matic-front)"
          />

          {/* Handlebar & Windshield / Visor */}
          <path
            d="M210 70 L232 50 L242 60 L220 76 Z"
            fill="#0284c7"
          />
          <path
            d="M225 54 L240 40 L248 48 L232 60 Z"
            fill="#38bdf8"
            opacity="0.8"
          />
          <rect x="204" y="65" width="22" height="4" rx="2" fill="#0f172a" transform="rotate(-15 204 65)" />

          {/* Front Dual LED Headlight glow */}
          <path d="M252 86 L262 90 L248 98 Z" fill="#38bdf8" />
          <line x1="262" y1="90" x2="295" y2="94" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />

          {/* Front Telescopic Suspension & Mudguard */}
          <line x1="250" y1="126" x2="232" y2="78" stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
          <line x1="247" y1="120" x2="230" y2="82" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M232 108 Q248 100 262 106" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" />

          {/* Gradients */}
          <defs>
            <linearGradient id="matic-body" x1="75" y1="80" x2="155" y2="115" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284c7" />
              <stop offset="1" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="matic-front" x1="190" y1="72" x2="255" y2="130" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38bdf8" />
              <stop offset="0.4" stopColor="#0284c7" />
              <stop offset="1" stopColor="#0c4a6e" />
            </linearGradient>
          </defs>
        </svg>
      )}
    </div>
  );
}

