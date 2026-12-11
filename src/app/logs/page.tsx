"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { db, ServiceLog, Vehicle, ServiceCategory, ensureServiceCategories } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ServiceLogFormFullscreen } from "@/components/service-log-form-fullscreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Sparkles, Wrench, Search, SlidersHorizontal, X, ChevronRight, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const COMMON_TAGS = [
  "Ganti Oli Mesin",
  "Oli Gardan",
  "Filter Udara",
  "Busi",
  "Kampas Rem",
  "Servis CVT",
  "Servis Rutin",
];

function LogsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [logs, setLogs] = useState<ServiceLog[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>("all");
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>("all");
  const [customDateFrom, setCustomDateFrom] = useState<string>("");
  const [customDateTo, setCustomDateTo] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLogId, setEditingLogId] = useState<number | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    vehicleId: "",
    odometer: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    nextInterval: "4000",
    cost: "",
  });

  const loadData = async () => {
    const [allLogs, allVehicles, allCategories] = await Promise.all([
      db.serviceLogs.reverse().toArray(),
      db.vehicles.toArray(),
      ensureServiceCategories(),
    ]);
    setLogs(allLogs);
    setVehicles(allVehicles);
    setCategories(allCategories);
    setIsDataLoaded(true);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!isDataLoaded) return;

    const vId = searchParams.get("vehicleId");
    if (vId) {
      setSelectedVehicleFilter(vId);
    }

    if (searchParams.get("new") === "1") {
      const targetVehicle = vId
        ? vehicles.find((v) => v.id?.toString() === vId) || vehicles[0]
        : vehicles[0];

      setEditingLogId(null);
      setFormData({
        vehicleId: targetVehicle?.id?.toString() || "",
        odometer: targetVehicle?.lastOdometer?.toString() || "",
        date: new Date().toISOString().split("T")[0],
        description: "",
        nextInterval: "4000",
        cost: "",
      });
      setIsModalOpen(true);

      router.replace(vId ? `/logs?vehicleId=${vId}` : "/logs", { scroll: false });
    }
  }, [isDataLoaded, searchParams, vehicles, router]);

  const openAddModal = () => {
    setEditingLogId(null);
    setFormData({
      vehicleId: vehicles.length > 0 ? (vehicles[0].id?.toString() || "") : "",
      odometer: vehicles.length > 0 ? (vehicles[0].lastOdometer?.toString() || "") : "",
      date: new Date().toISOString().split("T")[0],
      description: "",
      nextInterval: "4000",
      cost: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (log: ServiceLog) => {
    setEditingLogId(log.id || null);
    setFormData({
      vehicleId: log.vehicleId.toString(),
      odometer: log.odometer.toString(),
      date: log.date,
      description: log.description,
      nextInterval: (log.nextInterval || 4000).toString(),
      cost: log.cost ? log.cost.toString() : "",
    });
    setIsModalOpen(true);
  };

  const addTagToDescription = (tag: string) => {
    setFormData((prev) => {
      const current = prev.description.trim();
      if (!current) return { ...prev, description: tag };
      if (current.includes(tag)) return prev;
      return { ...prev, description: `${current}, ${tag}` };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vehicleId) {
      toast({ variant: "destructive", title: "Pilih kendaraan" });
      return;
    }

    try {
      const odo = parseInt(formData.odometer) || 0;
      const vehicleId = parseInt(formData.vehicleId);
      const interval = parseInt(formData.nextInterval) || 4000;
      const costNumber = formData.cost ? parseInt(formData.cost) : undefined;

      if (editingLogId) {
        await db.serviceLogs.update(editingLogId, {
          vehicleId,
          odometer: odo,
          date: formData.date,
          description: formData.description,
          nextInterval: interval,
          cost: costNumber,
        });
        toast({ title: "Riwayat servis diperbarui" });
      } else {
        await db.serviceLogs.add({
          vehicleId,
          odometer: odo,
          date: formData.date,
          description: formData.description,
          nextInterval: interval,
          cost: costNumber,
        });

        // Update odometer terbaru di kendaraan jika lebih besar
        const vehicle = await db.vehicles.get(vehicleId);
        if (vehicle && odo > (vehicle.lastOdometer || 0)) {
          await db.vehicles.update(vehicleId, { lastOdometer: odo });
        }
        toast({ title: "Catatan servis berhasil disimpan" });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast({ variant: "destructive", title: "Gagal menyimpan riwayat" });
    }
  };

  const hasActiveFilters =
    selectedVehicleFilter !== "all" ||
    selectedDateFilter !== "all" ||
    selectedCategoryFilter !== "all" ||
    sortBy !== "newest";

  const resetAllFilters = () => {
    setSelectedVehicleFilter("all");
    setSelectedDateFilter("all");
    setCustomDateFrom("");
    setCustomDateTo("");
    setSelectedCategoryFilter("all");
    setSortBy("newest");
  };

  const filteredLogs = logs
    .filter((log) => {
      const matchesVehicle =
        selectedVehicleFilter === "all" ||
        log.vehicleId.toString() === selectedVehicleFilter;
      if (!matchesVehicle) return false;

      if (selectedDateFilter !== "all") {
        const logDate = new Date(log.date);
        if (isNaN(logDate.getTime())) return false;
        const now = new Date();

        if (selectedDateFilter === "30d") {
          const cutoff = new Date(now);
          cutoff.setDate(now.getDate() - 30);
          if (logDate < cutoff) return false;
        } else if (selectedDateFilter === "90d") {
          const cutoff = new Date(now);
          cutoff.setDate(now.getDate() - 90);
          if (logDate < cutoff) return false;
        } else if (selectedDateFilter === "year") {
          if (logDate.getFullYear() !== now.getFullYear()) return false;
        } else if (selectedDateFilter === "custom") {
          if (customDateFrom && log.date < customDateFrom) return false;
          if (customDateTo && log.date > customDateTo) return false;
        }
      }

      if (selectedCategoryFilter !== "all") {
        const desc = (log.description || "").toLowerCase();
        if (!desc.includes(selectedCategoryFilter.toLowerCase())) return false;
      }

      const query = searchQuery.trim().toLowerCase();
      if (!query) return true;

      const v = vehicles.find((veh) => veh.id === log.vehicleId);
      return (
        (log.description || "").toLowerCase().includes(query) ||
        (v?.name || "").toLowerCase().includes(query) ||
        (v?.plate || "").toLowerCase().includes(query) ||
        log.date.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "oldest") {
        const cmp = a.date.localeCompare(b.date);
        return cmp !== 0 ? cmp : (a.id || 0) - (b.id || 0);
      }
      if (sortBy === "highest") return (b.cost || 0) - (a.cost || 0);
      if (sortBy === "lowest") return (a.cost || 0) - (b.cost || 0);
      const cmp = b.date.localeCompare(a.date);
      return cmp !== 0 ? cmp : (b.id || 0) - (a.id || 0);
    });

  const activeVehicleName =
    selectedVehicleFilter === "all"
      ? null
      : vehicles.find((v) => v.id?.toString() === selectedVehicleFilter)?.name;

  const formatDate = (dateStr: string) => {
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (isModalOpen) {
    return (
      <ServiceLogFormFullscreen
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          loadData();
        }}
        vehicles={vehicles}
        defaultVehicleId={
          selectedVehicleFilter !== "all" ? selectedVehicleFilter : undefined
        }
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      {/* Signature Dynamic Wave Background */}
      <PageWaveBackground />

      {/* Header: Tombol Kembali, Nama Halaman, Jumlah Catatan & Tombol Catat */}
      <StickyHeader className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackHref="/" label="Kembali" />
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight truncate">Riwayat Servis</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {filteredLogs.length} catatan{activeVehicleName ? ` • ${activeVehicleName}` : " tercatat"}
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
          {logs.length > 0 && (
            <button
              onClick={openAddModal}
              className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-3.5 h-9 text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-950/20 active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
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
            placeholder="Cari catatan servis atau unit..."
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
          aria-label="Filter riwayat servis"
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

      {/* Minimalist Logs List */}
      <section className="relative z-10 space-y-2 pt-0.5">
        {filteredLogs.map((log) => {
          const v = vehicles.find((veh) => veh.id === log.vehicleId);
          return (
            <Link
              key={log.id}
              href={`/logs/detail?id=${log.id}`}
              className="block bg-white rounded-2xl border border-slate-100/90 p-3.5 space-y-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:border-emerald-200/60 active:scale-[0.99] transition-[transform,border-color] duration-150 group"
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Wrench className="w-4 h-4 stroke-[2.2px]" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h3 className="font-bold text-slate-900 text-xs truncate group-hover:text-emerald-900 transition-colors duration-150">
                      {log.description || "Servis Berkala"}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 truncate">
                      {v?.name || "Unit"}
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
              </div>

              {/* Compact Meta Row */}
              <div className="pt-2 border-t border-slate-100/80 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 font-medium truncate">
                  {formatDate(log.date)} • {log.odometer.toLocaleString("id-ID")} km
                </span>
                {log.nextInterval ? (
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0">
                    +{log.nextInterval.toLocaleString("id-ID")} km
                  </span>
                ) : null}
              </div>
            </Link>
          );
        })}

        {filteredLogs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3">
              <Wrench className="w-7 h-7 text-emerald-600 stroke-[2px]" />
            </div>
            <p className="text-sm font-bold text-slate-800">Belum Ada Riwayat Servis</p>
            <p className="text-xs text-slate-400 mt-0.5 mb-5 max-w-[230px]">
              Catat servis rutin agar performa motor selalu dalam kondisi prima.
            </p>
            <button
              onClick={openAddModal}
              className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-6 h-11 text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-950/15 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4 text-emerald-400 stroke-[2.5px]" />
              <span>Tambah Servis</span>
            </button>
          </div>
        )}
      </section>

      {/* Native-style Filter Bottom Sheet (Unit, Tanggal & Kategori Servis) */}
      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          {/* Native drag handle */}
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">Filter Riwayat Servis</SheetTitle>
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

          <div className="mt-4 space-y-5 max-h-[58vh] overflow-y-auto no-scrollbar pr-0.5">
            {/* 0. Urutkan */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Urutkan</p>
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

            {/* 1. Filter Nama Unit */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Unit Kendaraan</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedVehicleFilter("all")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                    selectedVehicleFilter === "all"
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  Semua Unit
                </button>
                {vehicles.map((v) => {
                  const idStr = v.id?.toString() || "";
                  const isSelected = selectedVehicleFilter === idStr;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVehicleFilter(idStr)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                        isSelected
                          ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                          : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                      )}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Filter Tanggal */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Tanggal Servis</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "all", label: "Semua Waktu" },
                  { key: "30d", label: "30 Hari Terakhir" },
                  { key: "90d", label: "3 Bulan Terakhir" },
                  { key: "year", label: "Tahun Ini" },
                  { key: "custom", label: "Pilih Tanggal" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedDateFilter(opt.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                      selectedDateFilter === opt.key
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {selectedDateFilter === "custom" && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-500">Dari</Label>
                    <Input
                      type="date"
                      value={customDateFrom}
                      onChange={(e) => setCustomDateFrom(e.target.value)}
                      className="h-9 rounded-xl text-xs border-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-500">Sampai</Label>
                    <Input
                      type="date"
                      value={customDateTo}
                      onChange={(e) => setCustomDateTo(e.target.value)}
                      className="h-9 rounded-xl text-xs border-slate-200"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3. Filter Kategori Servis */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Kategori Servis</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter("all")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                    selectedCategoryFilter === "all"
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  Semua Kategori
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id ?? cat.name}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat.name)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                      selectedCategoryFilter === cat.name
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Button
              type="button"
              onClick={() => setIsFilterOpen(false)}
              className="w-full h-11 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-xs font-bold shadow-md shadow-emerald-950/15"
            >
              Terapkan ({filteredLogs.length} catatan)
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <BottomNav activeTab="service" />
    </div>
  );
}

export default function LogsPage() {
  return (
    <Suspense fallback={null}>
      <LogsPageContent />
    </Suspense>
  );
}
