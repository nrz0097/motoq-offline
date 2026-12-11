"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface SmartScooterGraphicProps {
  imageUrl?: string;
  alt?: string;
  className?: string;
  type?: string;
}

export function SmartScooterGraphic({
  imageUrl,
  alt = "Smart Scooter",
  className,
}: SmartScooterGraphicProps) {
  // If user uploaded their custom motorcycle photo, show it pure transparent without any glow aura or blend artifacts
  if (imageUrl) {
    return (
      <div className={cn("relative z-20 w-full flex items-center justify-center py-0", className)}>
        {/* Motorcycle photo floating pure transparent */}
        <div className="relative z-20 w-full h-[220px] max-w-[340px] flex items-center justify-center">
          <Image
            src={imageUrl}
            alt={alt}
            fill
            sizes="(max-width: 768px) 100vw, 340px"
            style={{ objectFit: "contain" }}
            className="transition-transform duration-150 hover:scale-105"
            priority
          />
        </div>
      </div>
    );
  }

  // Modern High-End Smart Scooter Vector floating seamlessly on the page
  return (
    <div className={cn("relative z-20 w-full flex items-center justify-center select-none py-2", className)}>
      {/* Dynamic Organic Lime/Green Aurora Backdrop */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[220px] z-0 opacity-80 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 60% 40%, rgba(167, 243, 208, 0.75) 0%, rgba(190, 242, 100, 0.5) 45%, rgba(240, 253, 244, 0) 75%)",
          transform: "rotate(-12deg) scale(1.1)",
        }}
      />

      {/* Enlarged Vector Scooter */}
      <svg
        viewBox="0 0 360 300"
        className="relative z-20 w-full max-w-[290px] h-auto drop-shadow-2xl transition-transform duration-150 hover:scale-105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ground Contact Shadow */}
        <ellipse cx="175" cy="272" rx="125" ry="14" fill="#0f172a" opacity="0.14" />
        <ellipse cx="150" cy="272" rx="75" ry="8" fill="#0f172a" opacity="0.18" />

        {/* REAR WHEEL & TIRE */}
        <g id="rear-wheel">
          <circle cx="280" cy="216" r="38" fill="#1e293b" />
          <circle cx="280" cy="216" r="30" stroke="#334155" strokeWidth="6" />
          <circle cx="280" cy="216" r="23" fill="#0f172a" />
          {/* Wheel Spokes */}
          <line x1="280" y1="193" x2="280" y2="239" stroke="#64748b" strokeWidth="2.5" />
          <line x1="257" y1="216" x2="303" y2="216" stroke="#64748b" strokeWidth="2.5" />
          <circle cx="280" cy="216" r="8" fill="#22c55e" />
          <circle cx="280" cy="216" r="3" fill="#ffffff" />
          {/* Rear Hugger / Mudguard */}
          <path d="M255 186 Q285 174 315 196" stroke="#1e293b" strokeWidth="7" strokeLinecap="round" />
        </g>

        {/* FRONT WHEEL & TIRE (Perspective 3/4 front view) */}
        <g id="front-wheel">
          <circle cx="120" cy="226" r="42" fill="#1e293b" />
          <circle cx="120" cy="226" r="34" stroke="#0f172a" strokeWidth="6" />
          {/* Disc brake with neon lime caliper */}
          <circle cx="120" cy="226" r="24" stroke="#94a3b8" strokeWidth="4" strokeDasharray="6 3" />
          <circle cx="120" cy="226" r="12" fill="#334155" />
          <rect x="132" y="210" width="10" height="18" rx="3" fill="#22c55e" />
          <circle cx="120" cy="226" r="4" fill="#ffffff" />
          {/* Front Fender / Mudguard (Dark Matte) */}
          <path
            d="M90 215 Q115 180 155 190"
            stroke="#1e293b"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Side Reflector */}
          <rect x="142" y="208" width="5" height="12" rx="2" fill="#f59e0b" />
        </g>

        {/* SCOOTER CHASSIS, DECK & MOTOR */}
        <g id="frame-and-deck">
          {/* Lower Swingarm & Motor casing */}
          <path d="M210 230 L275 220 L275 208 L220 205 Z" fill="#1e293b" />
          
          {/* Low Footboard / Deck */}
          <path
            d="M148 214 L240 210 L236 195 L160 198 Z"
            fill="#0f172a"
          />
          {/* Bright Neon Lime Accent Trim on Footboard (Iconic detail from reference photo) */}
          <path
            d="M148 212 L238 208"
            stroke="#22c55e"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>

        {/* REAR BODYWORK & SEAT */}
        <g id="rear-body">
          {/* Rear Underseat Cowl */}
          <path
            d="M200 185 L285 182 L275 160 L210 162 Z"
            fill="#334155"
          />
          {/* Subtle neon lime accent stripe */}
          <path d="M250 178 L275 177" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Premium Ergonomic Scooter Saddle / Seat */}
          <path
            d="M185 162 Q230 156 288 160 Q292 165 285 174 Q230 172 180 172 Z"
            fill="#0f172a"
          />
          {/* Leather stitch accent line */}
          <path d="M192 164 Q230 160 280 163" stroke="#475569" strokeWidth="1.2" />

          {/* Passenger Footpeg */}
          <rect x="235" y="196" width="12" height="6" rx="2" fill="#94a3b8" />
        </g>

        {/* FRONT SHIELD & APRON (Futuristic Smart Scooter Face) */}
        <g id="front-shield">
          {/* Front Telescopic Fork */}
          <line x1="120" y1="226" x2="160" y2="135" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
          <line x1="125" y1="210" x2="158" y2="140" stroke="#94a3b8" strokeWidth="2" />

          {/* Main Front Body Fairing (Gunmetal Dark Grey) */}
          <path
            d="M152 135 L178 140 L174 200 L146 200 L140 165 Z"
            fill="url(#front-body-grad)"
          />

          {/* Front Face Panel with Rounded Square Headlight (Direct reference match!) */}
          <path
            d="M158 138 L178 142 L172 188 L152 186 Z"
            fill="#1e293b"
          />

          {/* ICONIC ROUNDED-SQUARE NEON LIME HEADLIGHT (Just like in the photo!) */}
          <rect
            x="156"
            y="152"
            width="22"
            height="22"
            rx="6"
            fill="#0f172a"
            stroke="#22c55e"
            strokeWidth="3.5"
          />
          {/* Inner Projector Lens */}
          <circle cx="167" cy="163" r="5" fill="#f8fafc" />
          <circle cx="167" cy="163" r="2" fill="#22c55e" />
          {/* Glowing Headlight Beam Accent */}
          <path d="M156 160 L130 166 L130 174 L156 168 Z" fill="#22c55e" opacity="0.25" />
        </g>

        {/* HANDLEBARS & REARVIEW MIRRORS */}
        <g id="handlebar-and-mirrors">
          {/* Handlebar stem & console */}
          <path d="M162 136 L170 108 L180 110 L172 138 Z" fill="#0f172a" />
          
          {/* Digital Display Pod */}
          <rect x="166" y="104" width="14" height="10" rx="3" fill="#0f172a" stroke="#22c55e" strokeWidth="1" />
          
          {/* Left & Right Grips */}
          <line x1="148" y1="112" x2="198" y2="108" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
          <rect x="144" y="110" width="8" height="5" rx="1.5" fill="#020617" />
          <rect x="194" y="106" width="8" height="5" rx="1.5" fill="#020617" />

          {/* Left Mirror (Stands tall as in photo) */}
          <path d="M155 110 L146 86" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="144" cy="82" rx="7" ry="11" transform="rotate(-15 144 82)" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />

          {/* Right Mirror */}
          <path d="M190 108 L202 80" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="204" cy="76" rx="7" ry="11" transform="rotate(15 204 76)" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        </g>

        {/* DEFINITIONS & GRADIENTS */}
        <defs>
          <linearGradient id="front-body-grad" x1="140" y1="135" x2="178" y2="200" gradientUnits="userSpaceOnUse">
            <stop stopColor="#334155" />
            <stop offset="0.5" stopColor="#1e293b" />
            <stop offset="1" stopColor="#0f172a" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
