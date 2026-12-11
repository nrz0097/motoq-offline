"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Bike, Plus, FileText, SlidersHorizontal, Wrench, Fuel, ChevronRight } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  activeTab?: string;
}

export function BottomNav({ activeTab }: BottomNavProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isQuickSheetOpen, setIsQuickSheetOpen] = useState(false);

  const isHome = activeTab ? activeTab === "home" : pathname === "/";
  const isUnit = activeTab
    ? activeTab === "vehicles" || activeTab === "unit"
    : pathname.startsWith("/vehicles");
  const isDocument = activeTab
    ? activeTab === "documents"
    : pathname.startsWith("/documents");
  const isOther = activeTab
    ? activeTab === "other"
    : pathname.startsWith("/other") ||
      pathname.startsWith("/settings") ||
      pathname.startsWith("/reminders");

  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-50 px-4 pt-1 select-none pointer-events-none"
      style={{ paddingBottom: "calc(0.75rem + var(--safe-area-inset-bottom, 0px))" }}
    >
      {/* Soft bottom blur & fade mask so scrolled content behind/below the bar is obscured */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-16 bg-[#FDFDFD]/90 backdrop-blur-md pointer-events-none"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0%, black 55%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 55%)",
        }}
      />
      <div className="bg-[#0B2F1B] rounded-[26px] h-[66px] px-2 grid grid-cols-5 place-items-center shadow-[0_10px_35px_rgba(11,47,27,0.35)] border border-emerald-900/40 relative z-10 pointer-events-auto">
        {/* 1. Home */}
        <Link
          href="/"
          aria-label="Beranda"
          className={cn(
            "flex items-center justify-center w-11 h-11 rounded-2xl transition-[color,background-color,border-color,transform] duration-150",
            isHome
              ? "bg-white/15 text-white shadow-inner"
              : "text-white/70 hover:text-white hover:bg-white/10 active:scale-95"
          )}
        >
          <Home className={cn("w-5 h-5", isHome ? "text-emerald-400 stroke-[2.5px]" : "stroke-[2.2px]")} />
        </Link>

        {/* 2. Unit (Vehicles) */}
        <Link
          href="/vehicles"
          aria-label="Unit Motor"
          className={cn(
            "flex items-center justify-center w-11 h-11 rounded-2xl transition-[color,background-color,border-color,transform] duration-150",
            isUnit
              ? "bg-white/15 text-white shadow-inner"
              : "text-white/70 hover:text-white hover:bg-white/10 active:scale-95"
          )}
        >
          <Bike className={cn("w-5 h-5", isUnit ? "text-emerald-400 stroke-[2.5px]" : "stroke-[2.2px]")} />
        </Link>

        {/* 3. Center Big Plus Button for Quick Action (Servis / BBM) */}
        <button
          type="button"
          onClick={() => setIsQuickSheetOpen(true)}
          aria-label="Catat Servis atau BBM"
          className="group flex items-center justify-center"
        >
          <div className="w-12 h-12 rounded-full bg-emerald-400 hover:bg-emerald-300 text-[#0B2F1B] flex items-center justify-center shadow-md shadow-emerald-950/40 active:scale-90 transition-[color,background-color,border-color,transform] duration-150 group-hover:scale-105">
            <Plus className="w-6 h-6 stroke-[3px] text-[#0B2F1B]" />
          </div>
        </button>

        {/* 4. Document */}
        <Link
          href="/documents"
          aria-label="Dokumen"
          className={cn(
            "flex items-center justify-center w-11 h-11 rounded-2xl transition-[color,background-color,border-color,transform] duration-150",
            isDocument
              ? "bg-white/15 text-white shadow-inner"
              : "text-white/70 hover:text-white hover:bg-white/10 active:scale-95"
          )}
        >
          <FileText className={cn("w-5 h-5", isDocument ? "text-emerald-400 stroke-[2.5px]" : "stroke-[2.2px]")} />
        </Link>

        {/* 5. Other (Pengingat & Pengaturan) */}
        <Link
          href="/other"
          aria-label="Menu Lainnya"
          className={cn(
            "flex items-center justify-center w-11 h-11 rounded-2xl transition-[color,background-color,border-color,transform] duration-150",
            isOther
              ? "bg-white/15 text-white shadow-inner"
              : "text-white/70 hover:text-white hover:bg-white/10 active:scale-95"
          )}
        >
          <SlidersHorizontal className={cn("w-5 h-5", isOther ? "text-emerald-400 stroke-[2.5px]" : "stroke-[2.2px]")} />
        </Link>
      </div>

      {/* Bottom Sheet Pencatatan Cepat: Servis atau BBM */}
      <Sheet open={isQuickSheetOpen} onOpenChange={setIsQuickSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
          style={{ paddingBottom: "calc(1.5rem + var(--safe-area-inset-bottom, 0px))" }}
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <SheetTitle className="text-sm font-bold text-slate-900">Pencatatan Cepat</SheetTitle>
          </SheetHeader>

          <div className="pt-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                setIsQuickSheetOpen(false);
                const activeVehId =
                  typeof window !== "undefined"
                    ? localStorage.getItem("motoq_active_vehicle_id")
                    : null;
                router.push(
                  activeVehId ? `/logs?new=1&vehicleId=${activeVehId}` : "/logs?new=1"
                );
              }}
              className="w-full p-3.5 rounded-2xl border border-slate-100 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5 stroke-[2.2px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Catat Servis</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Riwayat perawatan, biaya & interval servis
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsQuickSheetOpen(false);
                const activeVehId =
                  typeof window !== "undefined"
                    ? localStorage.getItem("motoq_active_vehicle_id")
                    : null;
                router.push(
                  activeVehId
                    ? `/other/bbm?new=1&vehicleId=${activeVehId}`
                    : "/other/bbm?new=1"
                );
              }}
              className="w-full p-3.5 rounded-2xl border border-slate-100 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Fuel className="w-5 h-5 stroke-[2.2px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Catat BBM</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Pengisian bahan bakar & efisiensi km/L
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
