"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { db, Vehicle, ServiceLog, VehicleDocument } from "@/lib/db";
import { checkOdometerServiceAlert, syncScheduledNotifications } from "@/lib/reminders";
import { shareVehicleServiceSummary } from "@/lib/shareSummary";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Bike,
  Car,
  Gauge,
  User,
  Wrench,
  FileText,
  Edit3,
  Trash2,
  Camera,
  X,
  ChevronRight,
  Copy,
  Check,
  Plus,
  Hash,
  Calendar,
  Share2,
  Fuel,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from "lucide-react";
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

function VehicleDetailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const idParam = searchParams.get("id");
  const vehicleId = idParam ? Number(idParam) : null;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [serviceLogsCount, setServiceLogsCount] = useState<number>(0);
  const [docsCount, setDocsCount] = useState<number>(0);
  const [latestLog, setLatestLog] = useState<ServiceLog | null>(null);
  const [unitLogs, setUnitLogs] = useState<ServiceLog[]>([]);
  const [unitDocs, setUnitDocs] = useState<VehicleDocument[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Odometer Modal State
  const [isOdoModalOpen, setIsOdoModalOpen] = useState(false);
  const [odoInput, setOdoInput] = useState("");
  const [isSubmittingOdo, setIsSubmittingOdo] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Copy Feedback State
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadData = async () => {
    if (!vehicleId || isNaN(vehicleId)) {
      setLoading(false);
      return;
    }

    try {
      const data = await db.vehicles.get(vehicleId);
      if (data) {
        setVehicle(data);
        const [services, docs, logs] = await Promise.all([
          db.serviceLogs.where("vehicleId").equals(vehicleId).count(),
          db.documents.where("vehicleId").equals(vehicleId).toArray(),
          db.serviceLogs.where("vehicleId").equals(vehicleId).toArray(),
        ]);
        setServiceLogsCount(services);
        setDocsCount(docs.length);
        setUnitDocs(docs);
        setUnitLogs(logs);

        if (logs.length > 0) {
          const sorted = [...logs].sort((a, b) => b.odometer - a.odometer);
          setLatestLog(sorted[0]);
        } else {
          setLatestLog(null);
        }
      } else {
        setVehicle(null);
      }
    } catch (err) {
      console.error("Gagal mengambil data unit", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [vehicleId]);

  const copyToClipboard = (text: string, key: string, label: string) => {
    if (!text || text === "—") return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast({
      title: `${label} Disalin`,
      description: text,
    });
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const openQuickOdoModal = () => {
    if (!vehicle) return;
    setOdoInput((vehicle.lastOdometer || 0).toString());
    setIsOdoModalOpen(true);
  };

  const handleSaveOdometer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !vehicle) return;

    const newOdo = parseInt(odoInput);

    if (isNaN(newOdo) || newOdo < 0) {
      toast({
        variant: "destructive",
        title: "Angka Odometer Tidak Valid",
        description: "Odometer tidak boleh kosong atau bernilai negatif.",
      });
      return;
    }

    try {
      setIsSubmittingOdo(true);
      await db.vehicles.update(vehicleId, {
        lastOdometer: newOdo,
        lastOdometerUpdatedAt: new Date().toISOString(),
      });

      const alertRes = await checkOdometerServiceAlert(vehicleId, newOdo, vehicle.name);
      await syncScheduledNotifications();

      if (alertRes.level === "due" || alertRes.level === "warning") {
        toast({
          title: alertRes.level === "due" ? "Waktunya Servis!" : "Servis Segera Tiba",
          description: alertRes.message,
        });
      } else {
        toast({
          title: "Odometer Berhasil Diperbarui",
          description: `${newOdo.toLocaleString("id-ID")} km`,
        });
      }
      setIsOdoModalOpen(false);
      loadData();
    } catch {
      toast({ variant: "destructive", title: "Gagal memperbarui odometer" });
    } finally {
      setIsSubmittingOdo(false);
    }
  };

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleDeleteVehicle = () => {
    if (!vehicleId) return;
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteVehicle = async () => {
    if (!vehicleId) return;

    try {
      await db.vehicles.delete(vehicleId);
      await db.serviceLogs.where("vehicleId").equals(vehicleId).delete();
      await db.documents.where("vehicleId").equals(vehicleId).delete();
      await db.fuelLogs.where("vehicleId").equals(vehicleId).delete();

      toast({ title: "Unit berhasil dihapus" });
      router.push("/vehicles");
    } catch {
      toast({ variant: "destructive", title: "Gagal menghapus kendaraan" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center text-slate-400 text-xs">
        Memuat data unit...
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] px-5 pt-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-800">Unit Tidak Ditemukan</h2>
          <p className="text-xs text-slate-400 mt-1">Data kendaraan mungkin telah dihapus.</p>
        </div>
        <Link
          href="/vehicles"
          className="bg-[#0B2F1B] text-white text-xs font-bold px-5 py-2.5 rounded-2xl"
        >
          Kembali ke Garasi
        </Link>
      </div>
    );
  }

  if (isEditModalOpen) {
    return (
      <VehicleFormFullscreen
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={() => {
          setIsEditModalOpen(false);
          loadData();
        }}
        initialData={vehicle}
      />
    );
  }

  const isCar = vehicle.type === "mobil";

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      {/* Signature Dynamic Wave Background */}
      <PageWaveBackground />

      {/* 1. Header: Tombol Kembali, Judul & Ikon Bagikan */}
      <StickyHeader className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackHref="/vehicles" label="Kembali ke daftar unit" />
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">Detail Unit</h1>
            <p className="text-[11px] font-medium text-slate-400 truncate">{vehicle.plate}</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Bagikan ringkasan histori"
          onClick={async () => {
            try {
              const mode = await shareVehicleServiceSummary({
                vehicle,
                logs: unitLogs,
                docs: unitDocs,
              });
              toast({
                title:
                  mode === "shared"
                    ? "Ringkasan histori dibagikan"
                    : "Kartu histori diunduh & teks disalin",
              });
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : "";
              if (!msg.toLowerCase().includes("abort") && !msg.toLowerCase().includes("cancel")) {
                toast({ variant: "destructive", title: "Gagal membagikan histori" });
              }
            }
          }}
          className="w-9 h-9 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-[color,background-color,border-color,transform] duration-150 shrink-0"
        >
          <Share2 className="w-4 h-4 stroke-[2.2px]" />
        </button>
      </StickyHeader>

      {/* 2. Visual Vehicle Hero (Tanpa frame kotak, dengan padding agar gambar utuh) */}
      <section className="relative z-10">
        <div className="relative w-full aspect-video p-3 flex items-center justify-center">
          {vehicle.imageUrl ? (
            <div className="relative w-full h-full">
              <Image
                src={vehicle.imageUrl}
                alt={vehicle.name}
                fill
                className="object-contain drop-shadow-md"
                priority
              />
            </div>
          ) : (
            <div className="w-full h-full rounded-3xl bg-slate-50/70 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100/70 text-emerald-800 flex items-center justify-center mb-2 shadow-xs">
                {isCar ? (
                  <Car className="w-8 h-8 stroke-[2px]" />
                ) : (
                  <Bike className="w-8 h-8 stroke-[2px]" />
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-400">Foto belum diunggah</span>
            </div>
          )}

          {/* Tipe Badge (Atas Kanan) */}
          <div
            className={cn(
              "absolute top-2 right-2 px-2.5 py-1 rounded-xl text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 shadow-xs",
              isCar
                ? "bg-blue-50/90 text-blue-700 border-blue-200/80"
                : "bg-emerald-50/90 text-emerald-800 border-emerald-200/80"
            )}
          >
            {isCar ? <Car className="w-3 h-3" /> : <Bike className="w-3 h-3" />}
            <span>{isCar ? "Mobil" : "Motor"}</span>
          </div>
        </div>
      </section>

      {/* 3. Quick 3-Pill Stats Overview */}
      <section className="relative z-10 grid grid-cols-3 gap-2">
        {/* Odometer */}
        <div
          onClick={openQuickOdoModal}
          className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs cursor-pointer hover:border-emerald-200 transition-all active:scale-95"
        >
          <span className="text-[10px] font-medium text-slate-400">Odometer</span>
          <span className="text-xs font-bold font-mono text-slate-900 mt-0.5 truncate max-w-full">
            {(vehicle.lastOdometer || 0).toLocaleString("id-ID")}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">Update KM</span>
        </div>

        {/* Riwayat Servis */}
        <Link
          href={`/logs?vehicleId=${vehicle.id}`}
          className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs hover:border-emerald-200 transition-all active:scale-95"
        >
          <span className="text-[10px] font-medium text-slate-400">Servis</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5">
            {serviceLogsCount} Catatan
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">Lihat Log</span>
        </Link>

        {/* Dokumen */}
        <Link
          href={`/documents?vehicleId=${vehicle.id}`}
          className="bg-white border border-slate-100 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center shadow-xs hover:border-emerald-200 transition-all active:scale-95"
        >
          <span className="text-[10px] font-medium text-slate-400">Dokumen</span>
          <span className="text-xs font-bold text-slate-900 mt-0.5">
            {docsCount} Berkas
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">Brankas</span>
        </Link>
      </section>

      {/* 4. Spesifikasi & Data Legalitas (Sesuai PRD FR-1.1 & DB Schema) */}
      <section className="relative z-10 bg-white border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-1 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 stroke-[2.2px]" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 tracking-tight">
              Identitas & Spesifikasi
            </h2>
          </div>
        </div>

        <div className="divide-y divide-slate-100/80 text-xs">
          {/* Nama / Panggilan Unit */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Nama Unit</span>
            <span className="font-bold text-slate-800 text-right truncate">{vehicle.name}</span>
          </div>

          {/* Merek (Brand) */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Merek</span>
            <span className="font-semibold text-slate-800 text-right">
              {vehicle.brand || "—"}
            </span>
          </div>

          {/* Model / Varian */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Model / Tipe</span>
            <span className="font-semibold text-slate-800 text-right">
              {vehicle.model || "—"}
            </span>
          </div>

          {/* Tahun Perakitan */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Tahun Pembuatan</span>
            <span className="font-semibold text-slate-800 text-right">
              {vehicle.year ? vehicle.year.toString() : "—"}
            </span>
          </div>

          {/* Nama Pemilik */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Nama Pemilik</span>
            <span className="font-semibold text-slate-800 text-right">
              {vehicle.owner || "Pribadi"}
            </span>
          </div>

          {/* Nomor Rangka (VIN) */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Nomor Rangka (VIN)</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-slate-800 text-right text-[11px]">
                {vehicle.vin_number || "—"}
              </span>
              {vehicle.vin_number && (
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(vehicle.vin_number!, "vin", "Nomor Rangka")
                  }
                  className="p-1 text-slate-400 hover:text-emerald-600 rounded-md transition-colors"
                  title="Salin Nomor Rangka"
                >
                  {copiedKey === "vin" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Nomor Mesin */}
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">Nomor Mesin</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-slate-800 text-right text-[11px]">
                {vehicle.engine_number || "—"}
              </span>
              {vehicle.engine_number && (
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(vehicle.engine_number!, "engine", "Nomor Mesin")
                  }
                  className="p-1 text-slate-400 hover:text-emerald-600 rounded-md transition-colors"
                  title="Salin Nomor Mesin"
                >
                  {copiedKey === "engine" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Riwayat Servis & Dokumen Terkait Section */}
      <section className="relative z-10 space-y-2">
        <h3 className="text-xs font-bold text-slate-800 px-1">Menu Terkait Unit</h3>

        <div className="space-y-2">
          {/* Card Servis */}
          <Link
            href={`/logs?vehicleId=${vehicle.id}`}
            className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-2xl shadow-xs hover:border-emerald-200 transition-all group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 transition-colors">
                  Riwayat Servis
                </h4>
                <p className="text-[11px] font-medium text-slate-400">
                  {latestLog
                    ? `Terakhir: ${latestLog.odometer.toLocaleString("id-ID")} km`
                    : `${serviceLogsCount} catatan tercatat`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <span>{serviceLogsCount}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          {/* Card Dokumen */}
          <Link
            href={`/documents?vehicleId=${vehicle.id}`}
            className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-2xl shadow-xs hover:border-blue-200 transition-all group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-900 transition-colors">
                  Brankas Dokumen
                </h4>
                <p className="text-[11px] font-medium text-slate-400">
                  Pajak, STNK & legalitas kendaraan
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-blue-700">
              <span>{docsCount}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </div>
      </section>

      {/* 6. Quick Action Buttons */}
      <section className="relative z-10 pt-1 space-y-2">
        {/* Tombol Utama: Catat Servis & Catat BBM */}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/logs?vehicleId=${vehicle.id}&new=1`}
            className="bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl h-11 font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/15 active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4 text-emerald-400 stroke-[2.5px]" />
            <span className="text-xs font-bold tracking-wide">Catat Servis</span>
          </Link>

          <Link
            href={`/other/bbm?vehicleId=${vehicle.id}&new=1`}
            className="bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-900 rounded-2xl h-11 font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition-all"
          >
            <Fuel className="w-4 h-4 text-amber-600 stroke-[2.2px]" />
            <span className="text-xs font-bold tracking-wide">Catat BBM</span>
          </Link>
        </div>

        {/* Tombol Sekunder: Edit & Hapus */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-600 stroke-[2px]" />
            <span>Edit Data</span>
          </button>

          <button
            onClick={handleDeleteVehicle}
            className="h-10 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 hover:bg-rose-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600 stroke-[2px]" />
            <span>Hapus Unit</span>
          </button>
        </div>
      </section>

      {/* 7. QUICK ODOMETER UPDATE MODAL (Sesuai PRD FR-1.3) */}
      <Dialog open={isOdoModalOpen} onOpenChange={setIsOdoModalOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white">
          <DialogHeader className="space-y-0.5">
            <DialogTitle className="text-lg font-bold text-slate-900">Update Odometer</DialogTitle>
            <p className="text-xs text-slate-400">{vehicle.name} • {vehicle.plate}</p>
          </DialogHeader>

          <form onSubmit={handleSaveOdometer} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="quick-odo" className="text-xs font-semibold text-slate-700">
                Odometer Speedometer (km)
              </Label>
              <div className="relative">
                <Input
                  id="quick-odo"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min={0}
                  value={odoInput}
                  onChange={(e) => setOdoInput(e.target.value)}
                  onFocus={(e) => {
                    const el = e.currentTarget;
                    requestAnimationFrame(() => el.select());
                  }}
                  placeholder="0"
                  className="rounded-2xl h-12 pr-12 text-lg font-bold text-slate-900"
                  required
                  autoFocus
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                  km
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Sebelumnya: {(vehicle.lastOdometer || 0).toLocaleString("id-ID")} km
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOdoModalOpen(false)}
                className="flex-1 rounded-xl h-11 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingOdo}
                className="flex-1 rounded-xl h-11 text-xs font-bold bg-[#0B2F1B] hover:bg-[#072012] text-white shadow-md shadow-emerald-950/20"
              >
                {isSubmittingOdo ? "Menyimpan..." : "Simpan KM"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 9. Bottom Navigation Bar */}
      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Hapus Unit Kendaraan?"
        description="Seluruh riwayat servis dan dokumen terkait unit ini juga akan ikut terhapus."
        confirmLabel="Hapus Unit"
        onConfirm={confirmDeleteVehicle}
      />

      <BottomNav activeTab="vehicles" />
    </div>
  );
}

export default function VehicleDetailPage() {
  return (
    <Suspense fallback={null}>
      <VehicleDetailContent />
    </Suspense>
  );
}
