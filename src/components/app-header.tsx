import React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

interface AppHeaderProps {
  rightAction?: React.ReactNode;
  hasAlerts?: boolean;
}

export function AppHeader({ rightAction, hasAlerts = false }: AppHeaderProps) {
  return (
    <header className="relative z-10 flex justify-between items-center pb-1">
      {/* Brand MotoQ on the left */}
      <Link href="/" className="flex items-center gap-1 group select-none">
        <span className="text-lg font-black tracking-tight text-slate-900 group-hover:text-emerald-950 transition-colors">
          Moto<span className="text-emerald-500">Q</span>
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mb-2" />
      </Link>

      {/* Right Action: Custom or Default Notification Bell */}
      {rightAction ? (
        rightAction
      ) : (
        <Link href="/reminders">
          <button
            aria-label="Pusat Pengingat"
            className="w-8 h-8 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95 transition-all relative"
          >
            <Bell className="w-4 h-4 stroke-[2px]" />
            {hasAlerts && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>
        </Link>
      )}
    </header>
  );
}

