"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { db, ServiceLog, Vehicle } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ServiceLogFormFullscreen } from "@/components/service-log-form-fullscreen";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Wrench,
  Edit3,
  Trash2,
  Bike,
  Car,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

function ServiceLogDetailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const idParam = searchParams.get("id");
  const logId = idParam ? Number(idParam) : null;

  const [log, setLog] = useState<ServiceLog | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!logId || isNaN(logId)) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [foundLog, allVehicles] = await Promise.all([
        db.serviceLogs.get(logId),
        db.vehicles.toArray(),
      ]);

      setVehicles(allVehicles);

      if (foundLog) {
        setLog(foundLog);
        const foundVehicle =
          allVehicles.find((v) => v.id === foundLog.vehicleId) || null;
        setVehicle(foundVehicle);
      } else {
        setLog(null);
        setVehicle(null);
      }
    } catch (err) {
      console.error("Gagal memuat detail servis", err);
    } finally {
      setLoading(false);
    }
  }, [logId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatDate = (dateStr: string) => {
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleDeleteLog = () => {
    if (!logId) return;
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteLog = async () => {
    if (!logId) return;

    try {
      await db.serviceLogs.delete(logId);
      toast({ title: "Catatan servis dihapus" });
      router.push("/logs");
    } catch {
      toast({
        variant: "destructive",
        title: "Gagal menghapus catatan servis",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center text-slate-400 text-xs">
        Memuat detail servis...
      </div>
    );
  }

  if (!log) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] px-5 pt-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-800">Catatan Tidak Ditemukan</h2>
          <p className="text-xs text-slate-400 mt-1">Data servis mungkin telah dihapus.</p>
        </div>
        <Link
          href="/logs"
          className="bg-[#0B2F1B] text-white text-xs font-bold px-5 py-2.5 rounded-2xl"
        >
          Kembali ke Riwayat
        </Link>
      </div>
    );
  }

  if (isEditModalOpen) {
    return (
      <ServiceLogFormFullscreen
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={() => {
          setIsEditModalOpen(false);
          loadData();
        }}
        vehicles={vehicles}
        initialData={log}
      />
    );
  }

  const nextTargetOdo = log.odometer + (log.nextInterval || 0);
  const isCar = vehicle?.type === "mobil";

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      {/* Signature Dynamic Wave Background */}
      <PageWaveBackground />

      {/* 1. Header: Tombol Kembali & Judul */}
      <StickyHeader className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackHref="/logs" label="Kembali ke riwayat servis" />
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Detail Servis</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {vehicle ? `${vehicle.name} • ${vehicle.plate}` : formatDate(log.date)}
            </p>
          </div>
        </div>
      </StickyHeader>

      {/* 2. Quick 3-Pill Stats Overview (Seragam dengan Detail Unit) */}
      <section className="relative z-10 grid grid-cols-3 gap-2">
        {/* Odometer Saat Servis */}
        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Odometer</span>
          <span className="text-xs font-bold font-mono text-slate-900 mt-0.5 truncate max-w-full">
            {log.odometer.toLocaleString("id-ID")}
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">km servis</span>
        </div>

        {/* Target Servis Berikutnya */}
        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Berikutnya</span>
          <span className="text-xs font-bold font-mono text-emerald-700 mt-0.5 truncate max-w-full">
            {log.nextInterval ? nextTargetOdo.toLocaleString("id-ID") : "—"}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
            {log.nextInterval ? `+${log.nextInterval.toLocaleString("id-ID")} km` : "Target km"}
          </span>
        </div>

        {/* Biaya Servis */}
        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Biaya</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5 truncate max-w-full">
            {log.cost ? `Rp ${log.cost.toLocaleString("id-ID")}` : "—"}
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">
            {log.cost ? "Tercatat" : "Tanpa biaya"}
          </span>
        </div>
      </section>

      {/* 3. Informasi & Rincian Servis Card (Style sama dengan Identitas & Spesifikasi) */}
      <section className="relative z-10 bg-white border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-3xl p-4 space-y-3">
        <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
          <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Wrench className="w-3.5 h-3.5 stroke-[2.2px]" />
          </div>
          <h2 className="text-xs font-bold text-slate-900 tracking-tight">
            Informasi Servis
          </h2>
        </div>

        <div className="divide-y divide-slate-100/80 text-xs">
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Tanggal Servis</span>
            <span className="font-semibold text-slate-800 text-right">
              {formatDate(log.date)}
            </span>
          </div>

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Unit Kendaraan</span>
            <span className="font-bold text-slate-800 text-right truncate">
              {vehicle?.name || "—"}
            </span>
          </div>

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Nomor Polisi</span>
            <span className="font-mono font-bold text-slate-800 text-right">
              {vehicle?.plate || "—"}
            </span>
          </div>

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Odometer</span>
            <span className="font-mono font-semibold text-slate-800 text-right">
              {log.odometer.toLocaleString("id-ID")} km
            </span>
          </div>

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Interval Servis</span>
            <span className="font-semibold text-emerald-700 text-right">
              {log.nextInterval ? `+${log.nextInterval.toLocaleString("id-ID")} km` : "—"}
            </span>
          </div>

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Biaya Servis</span>
            <span className="font-semibold text-slate-800 text-right">
              {log.cost ? `Rp ${log.cost.toLocaleString("id-ID")}` : "—"}
            </span>
          </div>
        </div>

        {/* Rincian Pekerjaan Lengkap */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-medium text-slate-400 block">
            Rincian Pekerjaan
          </span>
          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50/80 p-3 rounded-2xl border border-slate-100 font-medium">
            {log.description || "Tidak ada rincian pekerjaan"}
          </p>
        </div>
      </section>

      {/* 4. Unit Terkait */}
      {vehicle && (
        <section className="relative z-10 space-y-2">
          <h3 className="text-xs font-bold text-slate-800 px-1">Unit Terkait</h3>
          <Link
            href={`/vehicles/detail?id=${vehicle.id}`}
            className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-2xl shadow-xs hover:border-emerald-200 transition-[color,background-color,border-color,transform] duration-150 group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                {isCar ? (
                  <Car className="w-4 h-4 stroke-[2.2px]" />
                ) : (
                  <Bike className="w-4 h-4 stroke-[2.2px]" />
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-900 transition-colors">
                  {vehicle.name}
                </h4>
                <p className="text-[11px] font-medium text-slate-400">
                  {vehicle.plate} • {(vehicle.lastOdometer || 0).toLocaleString("id-ID")} km
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </Link>
        </section>
      )}

      {/* 5. Tombol Aksi: Edit & Hapus */}
      <section className="relative z-10 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-600 stroke-[2px]" />
            <span>Edit Catatan</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteLog}
            className="h-10 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 hover:bg-rose-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600 stroke-[2px]" />
            <span>Hapus Catatan</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Hapus Catatan Servis?"
        description="Catatan riwayat servis ini akan dihapus secara permanen."
        confirmLabel="Hapus Catatan"
        onConfirm={confirmDeleteLog}
      />

      <BottomNav />
    </div>
  );
}

export default function ServiceLogDetailPage() {
  return (
    <Suspense fallback={null}>
      <ServiceLogDetailContent />
    </Suspense>
  );
}

