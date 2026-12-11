"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { db, VehicleDocument, Vehicle } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DocumentFormFullscreen } from "@/components/document-form-fullscreen";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  FileText,
  Edit3,
  Trash2,
  Bike,
  Car,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function DocumentDetailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const idParam = searchParams.get("id");
  const docId = idParam ? Number(idParam) : null;

  const [doc, setDoc] = useState<VehicleDocument | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!docId || isNaN(docId)) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [foundDoc, allVehicles] = await Promise.all([
        db.documents.get(docId),
        db.vehicles.toArray(),
      ]);

      setVehicles(allVehicles);

      if (foundDoc) {
        setDoc(foundDoc);
        const foundVehicle =
          allVehicles.find((v) => v.id === foundDoc.vehicleId) || null;
        setVehicle(foundVehicle);
      } else {
        setDoc(null);
        setVehicle(null);
      }
    } catch (err) {
      console.error("Gagal memuat detail dokumen", err);
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Permanen";
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatus = (expirationDate?: string) => {
    if (!expirationDate) {
      return {
        label: "Permanen",
        color: "text-slate-600 bg-slate-50 border-slate-200",
        sub: "Tanpa batas",
      };
    }

    const today = new Date();
    const expiry = new Date(expirationDate);
    const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: "Kedaluwarsa",
        color: "text-rose-600 bg-rose-50 border-rose-200",
        sub: `Lewat ${Math.abs(diffDays)} hari`,
      };
    }
    if (diffDays <= 30) {
      return {
        label: `H-${diffDays}`,
        color: "text-amber-700 bg-amber-50 border-amber-200",
        sub: `Sisa ${diffDays} hari`,
      };
    }
    return {
      label: "Aktif",
      color: "text-emerald-700 bg-emerald-50 border-emerald-200/80",
      sub: `Sisa ${diffDays} hari`,
    };
  };

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleDeleteDoc = () => {
    if (!docId) return;
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteDoc = async () => {
    if (!docId) return;

    try {
      await db.documents.delete(docId);
      toast({ title: "Dokumen dihapus" });
      router.push("/documents");
    } catch {
      toast({ variant: "destructive", title: "Gagal menghapus dokumen" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center text-slate-400 text-xs">
        Memuat detail dokumen...
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] px-5 pt-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-800">Dokumen Tidak Ditemukan</h2>
          <p className="text-xs text-slate-400 mt-1">Berkas mungkin telah dihapus.</p>
        </div>
        <Link
          href="/documents"
          className="bg-[#0B2F1B] text-white text-xs font-bold px-5 py-2.5 rounded-2xl"
        >
          Kembali ke Brankas
        </Link>
      </div>
    );
  }

  if (isEditModalOpen) {
    return (
      <DocumentFormFullscreen
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={() => {
          setIsEditModalOpen(false);
          loadData();
        }}
        vehicles={vehicles}
        initialData={doc}
      />
    );
  }

  const status = getStatus(doc.expirationDate);
  const isCar = vehicle?.type === "mobil";

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      {/* 1. Header */}
      <StickyHeader className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackHref="/documents" label="Kembali ke brankas dokumen" />
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">
              Detail Dokumen
            </h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {vehicle ? `${vehicle.name} • ${vehicle.plate}` : doc.type}
            </p>
          </div>
        </div>
      </StickyHeader>

      {/* 3. Quick 3-Pill Stats Overview */}
      <section className="relative z-10 grid grid-cols-3 gap-2">
        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Jenis</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5 truncate max-w-full">
            {doc.type}
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">Dokumen</span>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Status</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5 truncate max-w-full">
            {status.label}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
            {status.sub}
          </span>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs">
          <span className="text-[10px] font-medium text-slate-400">Berlaku</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5 truncate max-w-full">
            {doc.expirationDate ? formatDate(doc.expirationDate) : "—"}
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">
            {doc.expirationDate ? "Batas akhir" : "Permanen"}
          </span>
        </div>
      </section>

      {/* 4. Informasi Dokumen Card */}
      <section className="relative z-10 bg-white border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-1 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileText className="w-3.5 h-3.5 stroke-[2.2px]" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 tracking-tight">
              Informasi Dokumen
            </h2>
          </div>
          <span
            className={cn(
              "text-[10px] font-bold px-2 py-0.5 rounded-full border",
              status.color
            )}
          >
            {status.label}
          </span>
        </div>

        <div className="divide-y divide-slate-100/80 text-xs">
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Jenis Dokumen</span>
            <span className="font-bold text-slate-800 text-right">{doc.type}</span>
          </div>

          {doc.scope === "owner" || !doc.vehicleId ? (
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">Nama Pemilik</span>
              <span className="font-semibold text-slate-800 text-right truncate">
                {doc.ownerName || "Pribadi"}
              </span>
            </div>
          ) : (
            <>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-400">Unit Kendaraan</span>
                <span className="font-semibold text-slate-800 text-right truncate">
                  {vehicle?.name || "—"}
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-400">Nomor Polisi</span>
                <span className="font-mono font-bold text-slate-800 text-right">
                  {vehicle?.plate || "—"}
                </span>
              </div>
            </>
          )}

          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Masa Berlaku</span>
            <span className="font-semibold text-slate-800 text-right">
              {formatDate(doc.expirationDate)}
            </span>
          </div>

          {doc.estimatedCost && doc.estimatedCost > 0 && (
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">Estimasi Biaya / Pajak</span>
              <span className="font-bold text-emerald-700 text-right">
                Rp {doc.estimatedCost.toLocaleString("id-ID")}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 5. Unit Terkait */}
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

      {/* 6. Tombol Aksi: Edit & Hapus */}
      <section className="relative z-10 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-600 stroke-[2px]" />
            <span>Edit Dokumen</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteDoc}
            className="h-10 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 hover:bg-rose-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600 stroke-[2px]" />
            <span>Hapus Dokumen</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Hapus Dokumen?"
        description="Berkas dokumen ini akan dihapus secara permanen dari brankas."
        confirmLabel="Hapus Dokumen"
        onConfirm={confirmDeleteDoc}
      />

      <BottomNav activeTab="documents" />
    </div>
  );
}

export default function DocumentDetailPage() {
  return (
    <Suspense fallback={null}>
      <DocumentDetailContent />
    </Suspense>
  );
}

