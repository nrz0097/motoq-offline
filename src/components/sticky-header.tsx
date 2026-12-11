"use client";

import { useEffect, useState, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StickyHeaderProps {
  children: ReactNode;
  className?: string;
}

export function StickyHeader({ children, className }: StickyHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className="sticky !mt-0 z-40 -mx-5 px-5 pt-6 pb-2.5"
      style={{ top: "var(--safe-area-inset-top, 0px)" }}
    >
      {/* Background & blur layer dengan animasi fade opacity */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-[#FDFDFD]/90 backdrop-blur-md border-b border-slate-100/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] pointer-events-none transition-opacity duration-200 ease-out",
          isScrolled ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Konten header tetap berada di atas background layer */}
      <div className={cn("relative z-10", className)}>{children}</div>
    </header>
  );
}
