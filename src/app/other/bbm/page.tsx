"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { db, Vehicle, FuelLog, FuelType, ensureFuelTypes } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { FuelLogFormFullscreen } from "@/components/fuel-log-form-fullscreen";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import {
  Fuel,
  Plus,
  Trash2,
  Edit3,
  BarChart3,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

function BbmContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [fuelTypes, setFuelTypes] = useState<FuelType[]>([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>("all");
  const [selectedFuelTypeFilter, setSelectedFuelTypeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Add / Edit Fullscreen Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<FuelLog | null>(null);

  const loadData = async () => {
    const [v, f, ft] = await Promise.all([
      db.vehicles.toArray(),
      db.fuelLogs.toArray(),
      ensureFuelTypes(),
    ]);
    setVehicles(v);
    setFuelLogs(f);
    setFuelTypes(ft);
  };

  useEffect(() => {
    const init = async () => {
      await loadData();
      const paramVehId = searchParams.get("vehicleId");
      const openNew = searchParams.get("new") === "1";

      if (paramVehId) {
        setSelectedVehicleFilter(paramVehId);
      }

      if (openNew) {
        setEditingLog(null);
        setIsModalOpen(true);
      }
    };
    init();
  }, [searchParams]);

  const hasActiveFilters =
    selectedVehicleFilter !== "all" ||
    selectedFuelTypeFilter !== "all" ||
    sortBy !== "newest";

  const resetAllFilters = () => {
    setSelectedVehicleFilter("all");
    setSelectedFuelTypeFilter("all");
    setSortBy("newest");
  };

  const filteredFuels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fuelLogs
      .filter((item) => {
        if (
          selectedVehicleFilter !== "all" &&
          item.vehicleId.toString() !== selectedVehicleFilter
        ) {
          return false;
        }
        if (
          selectedFuelTypeFilter !== "all" &&
          (item.fuelType || "").toLowerCase() !== selectedFuelTypeFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;

        const v = vehicles.find((veh) => veh.id === item.vehicleId);
        return (
          (item.fuelType || "").toLowerCase().includes(q) ||
          (v?.name || "").toLowerCase().includes(q) ||
          (v?.plate || "").toLowerCase().includes(q) ||
          item.date.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "oldest") {
          const cmp = a.date.localeCompare(b.date);
          return cmp !== 0 ? cmp : (a.id || 0) - (b.id || 0);
        }
        if (sortBy === "highest") return (b.totalCost || 0) - (a.totalCost || 0);
        if (sortBy === "lowest") return (a.totalCost || 0) - (b.totalCost || 0);
        const cmp = b.date.localeCompare(a.date);
        return cmp !== 0 ? cmp : (b.id || 0) - (a.id || 0);
      });
  }, [fuelLogs, vehicles, searchQuery, selectedVehicleFilter, selectedFuelTypeFilter, sortBy]);

  const activeVehicleName =
    selectedVehicleFilter === "all"
      ? null
      : vehicles.find((v) => v.id?.toString() === selectedVehicleFilter)?.name;

  const openAddModal = () => {
    setEditingLog(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: FuelLog) => {
    setEditingLog(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    await db.fuelLogs.delete(id);
    toast({ title: "Catatan BBM dihapus" });
    await loadData();
  };

  if (isModalOpen) {
    return (
      <FuelLogFormFullscreen
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingLog(null);
        }}
        onSuccess={() => {
          setIsModalOpen(false);
          setEditingLog(null);
          loadData();
        }}
        vehicles={vehicles}
        initialData={editingLog}
        defaultVehicleId={
          selectedVehicleFilter !== "all" ? selectedVehicleFilter : undefined
        }
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      {/* Header */}
      <StickyHeader className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">Catatan BBM</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {filteredFuels.length} pengisian{activeVehicleName ? ` • ${activeVehicleName}` : " tercatat"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/other/analisa"
            aria-label="Buka Analisa"
            className="w-9 h-9 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            <BarChart3 className="w-4 h-4 text-indigo-600 stroke-[2.2px]" />
          </Link>
          {vehicles.length > 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-3.5 h-9 text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-950/20 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5px]" />
              <span>Catat</span>
            </button>
          )}
        </div>
      </StickyHeader>

      {/* Search Bar & Filter Icon */}
      <section className="relative z-10 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tipe BBM, unit, atau tanggal..."
            className="pl-9 pr-8 h-10 rounded-2xl bg-white border-slate-200/80 text-xs font-medium shadow-xs focus-visible:ring-emerald-500/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          aria-label="Filter catatan BBM"
          className={cn(
            "w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 relative transition-[color,background-color,border-color,transform] duration-150 active:scale-95 shadow-xs",
            hasActiveFilters
              ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
              : "bg-white text-slate-600 border-slate-200/80 hover:border-slate-300"
          )}
        >
          <SlidersHorizontal className="w-4 h-4 stroke-[2px]" />
          {hasActiveFilters && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0B2F1B]" />
          )}
        </button>
      </section>

      {/* Daftar Riwayat Pengisian */}
      <section className="relative z-10 space-y-2 pt-0.5">
        {filteredFuels.map((item) => {
          const v = vehicles.find((veh) => veh.id === item.vehicleId);
          return (
            <div
              key={item.id}
              className="bg-white border border-slate-100/90 rounded-2xl p-3.5 flex items-center justify-between gap-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Fuel className="w-4 h-4 stroke-[2.2px]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">
                      {item.liters.toLocaleString("id-ID")} Liter
                    </span>
                    {item.fuelType && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700">
                        {item.fuelType}
                      </span>
                    )}
                    {item.isFullTank && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                        Full
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 truncate">
                      • {v?.name || "Unit"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {item.date} • {item.odometer.toLocaleString("id-ID")} km
                    {item.totalCost ? ` • Rp ${item.totalCost.toLocaleString("id-ID")}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  aria-label="Edit catatan BBM"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  aria-label="Hapus catatan BBM"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredFuels.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-2.5">
              <Fuel className="w-6 h-6 text-amber-600 stroke-[2px]" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {fuelLogs.length === 0 ? "Belum Ada Catatan BBM" : "Tidak Ada Catatan Cocok"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 mb-4 max-w-[230px]">
              {fuelLogs.length === 0
                ? "Catat pengisian bensin untuk memantau efisiensi km/L dan pengeluaran BBM."
                : "Ubah kata kunci pencarian atau reset filter untuk melihat catatan lain."}
            </p>
            {fuelLogs.length === 0 ? (
              vehicles.length > 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-5 h-10 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-950/15 active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5px]" />
                  <span>Catat BBM</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  resetAllFilters();
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl px-5 h-10 text-xs font-bold transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}
      </section>

      {/* Bottom Sheet Filter Catatan BBM */}
      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">Filter Catatan BBM</SheetTitle>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Reset
                </button>
              )}
            </div>
          </SheetHeader>

          <div className="pt-4 space-y-4 max-h-[60vh] overflow-y-auto no-scrollbar">
            {/* Urutkan */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Urutkan
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "newest", label: "Terbaru" },
                  { key: "oldest", label: "Terlama" },
                  { key: "highest", label: "Biaya Terbanyak" },
                  { key: "lowest", label: "Biaya Terendah" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSortBy(opt.key as typeof sortBy)}
                    className={cn(
                      "px-3 h-8 rounded-2xl text-[11px] font-bold border transition-colors",
                      sortBy === opt.key
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Unit */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Unit Kendaraan
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedVehicleFilter("all")}
                  className={cn(
                    "px-3 h-8 rounded-2xl text-[11px] font-bold border transition-colors",
                    selectedVehicleFilter === "all"
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-slate-50 text-slate-600 border-slate-200/80"
                  )}
                >
                  Semua Unit
                </button>
                {vehicles.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => v.id && setSelectedVehicleFilter(v.id.toString())}
                    className={cn(
                      "px-3 h-8 rounded-2xl text-[11px] font-bold border transition-colors",
                      selectedVehicleFilter === v.id?.toString()
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80"
                    )}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Tipe BBM */}
            {fuelTypes.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Tipe Bahan Bakar
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedFuelTypeFilter("all")}
                    className={cn(
                      "px-3 h-8 rounded-2xl text-[11px] font-bold border transition-colors",
                      selectedFuelTypeFilter === "all"
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80"
                    )}
                  >
                    Semua Tipe
                  </button>
                  {fuelTypes.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      onClick={() => setSelectedFuelTypeFilter(ft.name)}
                      className={cn(
                        "px-3 h-8 rounded-2xl text-[11px] font-bold border transition-colors",
                        selectedFuelTypeFilter === ft.name
                          ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                          : "bg-slate-50 text-slate-600 border-slate-200/80"
                      )}
                    >
                      {ft.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <BottomNav activeTab="other" />
    </div>
  );
}

export default function BbmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center text-xs text-slate-400">
          Memuat catatan BBM...
        </div>
      }
    >
      <BbmContent />
    </Suspense>
  );
}
