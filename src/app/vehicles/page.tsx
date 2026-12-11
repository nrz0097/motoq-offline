"use client";

import { useState, useEffect, useRef } from "react";
import { db, Vehicle } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Bike, Car, Gauge, User, Camera, X, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VehicleFormFullscreen } from "@/components/vehicle-form-fullscreen";
import { cn } from "@/lib/utils";

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasBackContext, setHasBackContext] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filteredVehicles = vehicles
    .filter((vehicle) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [vehicle.name, vehicle.plate, vehicle.owner, vehicle.brand, vehicle.model]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (sortBy === "oldest") return (a.id || 0) - (b.id || 0);
      if (sortBy === "highest") return (b.lastOdometer || 0) - (a.lastOdometer || 0);
      if (sortBy === "lowest") return (a.lastOdometer || 0) - (b.lastOdometer || 0);
      return (b.id || 0) - (a.id || 0);
    });

  const loadVehicles = async () => {
    const list = await db.vehicles.toArray();
    setVehicles(list);
  };

  useEffect(() => {
    loadVehicles();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("from")) {
        setHasBackContext(true);
      }
    }
  }, []);

  if (isModalOpen) {
    return (
      <VehicleFormFullscreen
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          loadVehicles();
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      {/* Signature Dynamic Wave Background */}
      <PageWaveBackground />

      {/* Header: Nama Halaman, Deskripsi Singkat & Tombol Tambah di kanan jika ada data */}
      <StickyHeader className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {hasBackContext && <BackButton fallbackHref="/" label="Kembali" />}
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight truncate">Daftar Unit</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {filteredVehicles.length} unit terdaftar
            </p>
          </div>
        </div>
        {vehicles.length > 0 && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-3.5 h-9 text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-950/20 active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5px]" />
            <span>Tambah</span>
          </button>
        )}
      </StickyHeader>

      {/* Search Bar & Filter Button */}
      <section className="relative z-10 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Cari unit, plat nomor, pemilik..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8 h-10 rounded-2xl bg-white border-slate-200/80 text-xs font-medium shadow-xs focus-visible:ring-emerald-500/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          aria-label="Urutkan unit"
          className={cn(
            "w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 relative transition-[color,background-color,border-color,transform] duration-150 active:scale-95 shadow-xs",
            sortBy !== "newest"
              ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
              : "bg-white text-slate-600 border-slate-200/80 hover:border-slate-300"
          )}
        >
          <SlidersHorizontal className="w-4 h-4 stroke-[2px]" />
          {sortBy !== "newest" && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0B2F1B]" />
          )}
        </button>
      </section>

      {/* Vehicles List (List View Compact: Nama Unit, Tipe, Pemilik, Plat & Odometer) */}
      <section className="relative z-10 space-y-2 pt-1">
        {filteredVehicles.map((vehicle) => {
          const isCar = vehicle.type === "mobil";

          return (
            <Link
              key={vehicle.id}
              href={`/vehicles/detail?id=${vehicle.id}`}
              className="block bg-white border border-slate-100/90 shadow-[0_2px_8px_rgba(0,0,0,0.02)] rounded-2xl p-3 hover:shadow-md hover:border-emerald-200/60 transition-all duration-200 group active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                {/* Sisi Kiri: Ikon Tipe + Nama Unit + Pemilik */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      isCar
                        ? "bg-blue-50 text-blue-700"
                        : "bg-emerald-50 text-emerald-700"
                    )}
                  >
                    {isCar ? (
                      <Car className="w-4 h-4 stroke-[2.2px]" />
                    ) : (
                      <Bike className="w-4 h-4 stroke-[2.2px]" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-900 transition-colors">
                      {vehicle.name}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 truncate">
                      {vehicle.owner || "Pribadi"}
                    </p>
                  </div>
                </div>

                {/* Sisi Kanan: Plat Nomor Badge + Odometer Rata Kanan */}
                <div className="shrink-0 flex flex-col items-end justify-center gap-1 text-right">
                  <span className="bg-[#0B2F1B] text-emerald-300 font-mono text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-lg shadow-xs">
                    {vehicle.plate}
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-slate-600 whitespace-nowrap">
                    {(vehicle.lastOdometer || 0).toLocaleString("id-ID")}{" "}
                    <span className="text-[10px] font-sans text-slate-400 font-normal">km</span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        {filteredVehicles.length === 0 && (
          vehicles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-2.5">
                <Bike className="w-6 h-6 text-emerald-600 stroke-[2px]" />
              </div>
              <p className="text-sm font-bold text-slate-800">Belum Ada Unit</p>
              <p className="text-xs text-slate-400 mt-0.5 mb-4 max-w-[200px]">
                Daftarkan unit pertama Anda.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-5 h-10 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-950/15 active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5px]" />
                <span>Tambah Unit</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-14 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-2.5">
                <Search className="w-5 h-5 text-slate-400 stroke-[2px]" />
              </div>
              <p className="text-sm font-bold text-slate-800">Unit Tidak Ditemukan</p>
              <p className="text-xs text-slate-400 mt-0.5 mb-4 max-w-[220px]">
                Tidak ada unit yang cocok dengan &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl px-4 h-9 text-xs font-bold active:scale-95 transition-all"
              >
                Reset Pencarian
              </button>
            </div>
          )
        )}
      </section>

      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">Urutkan Unit</SheetTitle>
              {sortBy !== "newest" && (
                <button
                  type="button"
                  onClick={() => setSortBy("newest")}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Reset
                </button>
              )}
            </div>
          </SheetHeader>

          <div className="pt-4 space-y-2">
            <p className="text-xs font-bold text-slate-700">Urutan Tampilan</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "newest", label: "Terbaru" },
                { key: "oldest", label: "Terlama" },
                { key: "highest", label: "Odometer Terbanyak" },
                { key: "lowest", label: "Odometer Terendah" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setSortBy(opt.key as typeof sortBy);
                    setIsFilterOpen(false);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                    sortBy === opt.key
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <BottomNav activeTab="vehicles" />
    </div>
  );
}
