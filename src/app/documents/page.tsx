"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { db, VehicleDocument, Vehicle } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { DocumentFormFullscreen } from "@/components/document-form-fullscreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Plus,
  FileText,
  Search,
  SlidersHorizontal,
  X,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function DocumentsPage() {
  const [docs, setDocs] = useState<VehicleDocument[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasBackContext, setHasBackContext] = useState(false);

  const loadData = async () => {
    const [allDocs, allVehicles] = await Promise.all([
      db.documents.toArray(),
      db.vehicles.toArray(),
    ]);
    setDocs(allDocs);
    setVehicles(allVehicles);
  };

  useEffect(() => {
    loadData();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const vId = params.get("vehicleId");
      if (vId) {
        setSelectedVehicleFilter(vId);
      }
      if (vId || params.get("from")) {
        setHasBackContext(true);
      }
    }
  }, []);

  const getStatusInfo = (expirationDate?: string) => {
    if (!expirationDate) {
      return {
        key: "permanent",
        label: "Permanen",
        color: "text-slate-600 bg-slate-50 border-slate-200",
      };
    }

    const today = new Date();
    const expiry = new Date(expirationDate);
    const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        key: "expired",
        label: "Kedaluwarsa",
        color: "text-rose-600 bg-rose-50 border-rose-200",
      };
    }
    if (diffDays <= 30) {
      return {
        key: "warning",
        label: `Sisa ${diffDays} hari`,
        color: "text-amber-700 bg-amber-50 border-amber-200",
      };
    }
    return {
      key: "active",
      label: "Aktif",
      color: "text-emerald-700 bg-emerald-50 border-emerald-200/80",
    };
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Tanpa batas waktu";
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return `Berlaku s/d ${parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
  };

  const hasActiveFilters =
    selectedVehicleFilter !== "all" ||
    selectedStatusFilter !== "all" ||
    sortBy !== "newest";

  const resetAllFilters = () => {
    setSelectedVehicleFilter("all");
    setSelectedStatusFilter("all");
    setSortBy("newest");
  };

  const filteredDocs = docs
    .filter((doc) => {
      if (selectedVehicleFilter !== "all" && doc.vehicleId?.toString() !== selectedVehicleFilter) {
        return false;
      }

      const status = getStatusInfo(doc.expirationDate);
      if (selectedStatusFilter !== "all" && status.key !== selectedStatusFilter) {
        return false;
      }

      const query = searchQuery.trim().toLowerCase();
      if (!query) return true;

      const v = vehicles.find((veh) => veh.id === doc.vehicleId);
      return (
        (doc.type || "").toLowerCase().includes(query) ||
        (doc.ownerName || "").toLowerCase().includes(query) ||
        (v?.name || "").toLowerCase().includes(query) ||
        (v?.plate || "").toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "oldest") return (a.id || 0) - (b.id || 0);
      if (sortBy === "highest") return (b.estimatedCost || 0) - (a.estimatedCost || 0);
      if (sortBy === "lowest") return (a.estimatedCost || 0) - (b.estimatedCost || 0);
      return (b.id || 0) - (a.id || 0);
    });

  const activeVehicleName =
    selectedVehicleFilter === "all"
      ? null
      : vehicles.find((v) => v.id?.toString() === selectedVehicleFilter)?.name;

  if (isModalOpen) {
    return (
      <DocumentFormFullscreen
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

      {/* Header */}
      <StickyHeader className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {hasBackContext && <BackButton fallbackHref="/" label="Kembali" />}
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight truncate">Brankas Dokumen</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {filteredDocs.length} dokumen{activeVehicleName ? ` • ${activeVehicleName}` : " tersimpan"}
            </p>
          </div>
        </div>
        {docs.length > 0 && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-3.5 h-9 text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-950/20 active:scale-95 transition-[color,background-color,border-color,transform] duration-150 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5px]" />
            <span>Tambah</span>
          </button>
        )}
      </StickyHeader>

      {/* Search Bar & Filter Icon */}
      <section className="relative z-10 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari dokumen atau unit..."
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
          aria-label="Filter dokumen"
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

      {/* Minimalist Documents List */}
      <section className="relative z-10 space-y-2 pt-0.5">
        {filteredDocs.map((doc) => {
          const v = vehicles.find((veh) => veh.id === doc.vehicleId);
          const status = getStatusInfo(doc.expirationDate);

          return (
            <Link
              key={doc.id}
              href={`/documents/detail?id=${doc.id}`}
              className="block bg-white rounded-2xl border border-slate-100/90 p-3.5 space-y-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:border-emerald-200/60 active:scale-[0.99] transition-[transform,border-color] duration-150 group"
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 stroke-[2.2px]" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h3 className="font-bold text-slate-900 text-xs truncate group-hover:text-emerald-900 transition-colors duration-150">
                      {doc.type}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 truncate">
                      {doc.scope === "owner" || !doc.vehicleId
                        ? `Pemilik: ${doc.ownerName || "Pribadi"}`
                        : v?.name || "Unit"}
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] duration-150 shrink-0" />
              </div>

              {/* Compact Meta Row */}
              <div className="pt-2 border-t border-slate-100/80 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 font-medium truncate">
                  {formatDate(doc.expirationDate)}
                </span>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0",
                    status.color
                  )}
                >
                  {status.label}
                </span>
              </div>
            </Link>
          );
        })}

        {filteredDocs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3">
              <FileText className="w-7 h-7 text-emerald-600 stroke-[2px]" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {docs.length === 0 ? "Brankas Dokumen Kosong" : "Tidak Ada Dokumen Cocok"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 mb-5 max-w-[230px]">
              {docs.length === 0
                ? "Simpan salinan STNK atau SIM Anda agar mudah diakses kapan saja."
                : "Ubah kata kunci pencarian atau reset filter untuk melihat dokumen lain."}
            </p>
            {docs.length === 0 ? (
              <button
                onClick={() => setIsModalOpen(true)}
                className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl px-6 h-11 text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-950/15 active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
              >
                <Plus className="w-4 h-4 text-emerald-400 stroke-[2.5px]" />
                <span>Tambah Dokumen</span>
              </button>
            ) : (
              <button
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

      {/* Native-style Filter Bottom Sheet */}
      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">Filter Dokumen</SheetTitle>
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

            {/* 1. Filter Unit */}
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
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVehicleFilter(idStr)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                        selectedVehicleFilter === idStr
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

            {/* 2. Filter Status */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Status Masa Berlaku</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "all", label: "Semua Status" },
                  { key: "active", label: "Aktif" },
                  { key: "warning", label: "Segera Berakhir" },
                  { key: "expired", label: "Kedaluwarsa" },
                  { key: "permanent", label: "Permanen" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedStatusFilter(opt.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150",
                      selectedStatusFilter === opt.key
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                    )}
                  >
                    {opt.label}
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
              Terapkan ({filteredDocs.length} dokumen)
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <BottomNav activeTab="documents" />
    </div>
  );
}
