"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ThemeMode, getSavedTheme, applyTheme } from "@/lib/theme";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  History,
  Bell,
  SlidersHorizontal,
  Database,
  Info,
  FileLock2,
  ChevronRight,
  Sun,
  Moon,
  Smartphone,
  Check,
  Palette,
  BarChart3,
  Fuel,
} from "lucide-react";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  desc: string;
  icon: typeof Sun;
}> = [
  { mode: "light", label: "Terang", desc: "Tampilan cerah & bersih", icon: Sun },
  { mode: "dark", label: "Gelap", desc: "Nyaman di kondisi redup", icon: Moon },
  { mode: "system", label: "Sistem", desc: "Ikuti pengaturan perangkat", icon: Smartphone },
];

export default function OtherPage() {
  const [themeMode, setThemeMode] = useState<ThemeMode>("system");
  const [isThemeSheetOpen, setIsThemeSheetOpen] = useState(false);

  useEffect(() => {
    setThemeMode(getSavedTheme());
  }, []);

  const handleSelectTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyTheme(mode);
    setIsThemeSheetOpen(false);
  };

  const currentThemeLabel =
    THEME_OPTIONS.find((t) => t.mode === themeMode)?.label || "Sistem";

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-5 page-transition overflow-x-clip">
      {/* Signature Dynamic Wave Background */}
      <PageWaveBackground />

      {/* Header */}
      <StickyHeader className="space-y-0.5">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Menu Lainnya</h1>
        <p className="text-[11px] font-medium text-slate-400">
          Riwayat, analisa, pengingat, tema & pengelolaan data
        </p>
      </StickyHeader>

      {/* Grup 1: Aktivitas & Analisa */}
      <section className="relative z-10 space-y-1.5">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Aktivitas & Analisa
        </h2>
        <div className="bg-white border border-slate-100/90 rounded-3xl divide-y divide-slate-100/80 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* 1. Pengingat (Status Servis & Dokumen) */}
          <Link
            href="/other/pengingat"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Pengingat</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Status servis unit & masa berlaku dokumen
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>

          {/* 3. Riwayat Servis */}
          <Link
            href="/logs"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <History className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Riwayat Servis</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Catatan perawatan seluruh unit
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>

          {/* 4. Catatan BBM */}
          <Link
            href="/other/bbm"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Fuel className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Catatan BBM</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Riwayat pengisian & efisiensi bahan bakar
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>

          {/* 5. Analisa (Grafik Biaya Servis & Konsumsi BBM) */}
          <Link
            href="/other/analisa"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Analisa</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Grafik pengeluaran servis & konsumsi BBM
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>
        </div>
      </section>

      {/* Grup 2: Pengaturan & Data */}
      <section className="relative z-10 space-y-1.5">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Pengaturan & Data
        </h2>
        <div className="bg-white border border-slate-100/90 rounded-3xl divide-y divide-slate-100/80 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* 3. Pengaturan Reminder */}
          <Link
            href="/other/reminders"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Pengaturan Reminder</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Ambang batas jadwal servis & dokumen
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>

          {/* Tema Aplikasi */}
          <button
            type="button"
            onClick={() => setIsThemeSheetOpen(true)}
            className="w-full flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Palette className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Tema Aplikasi</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Mode saat ini: {currentThemeLabel}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </button>

          {/* 4. Manajemen Database */}
          <Link
            href="/other/database"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Manajemen Database</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Backup, restore & hapus data
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>
        </div>
      </section>

      {/* Grup 3: Informasi */}
      <section className="relative z-10 space-y-1.5">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Informasi
        </h2>
        <div className="bg-white border border-slate-100/90 rounded-3xl divide-y divide-slate-100/80 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* Kebijakan Privasi */}
          <Link
            href="/other/privacy"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <FileLock2 className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Kebijakan Privasi</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Penyimpanan lokal, tanpa akun & tanpa cloud
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>

          {/* Tentang Aplikasi */}
          <Link
            href="/other/about"
            className="flex items-center justify-between p-3.5 hover:bg-slate-50/70 active:bg-slate-50 transition-colors duration-150 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Info className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900">Tentang Aplikasi</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  Privasi offline & informasi MotoQ
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
          </Link>
        </div>
      </section>

      {/* 6. Versi Aplikasi (Teks Footer) */}
      <footer className="relative z-10 pt-2 text-center">
        <p className="text-[11px] font-medium text-slate-400">
          MotoQ Mobility OS • Versi 2.0
        </p>
      </footer>

      {/* Bottom Sheet: Pilih Tema */}
      <Sheet open={isThemeSheetOpen} onOpenChange={setIsThemeSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-7 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <SheetTitle className="text-sm font-bold text-slate-900">
              Pilih Tema Aplikasi
            </SheetTitle>
          </SheetHeader>

          <div className="mt-3 space-y-1.5">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = themeMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => handleSelectTheme(opt.mode)}
                  className={cn(
                    "w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-left transition-colors duration-150",
                    isSelected
                      ? "bg-emerald-50/80 text-emerald-900"
                      : "hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 stroke-[2.2px]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p className="text-[11px] text-slate-400">{opt.desc}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-emerald-600 stroke-[2.5px] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      <BottomNav />
    </div>
  );
}
