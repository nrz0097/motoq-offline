"use client";

import { useState, useEffect } from "react";
import {
  db,
  VehicleDocument,
  Vehicle,
  DocumentCategory,
  ensureDocumentCategories,
} from "@/lib/db";
import { syncScheduledNotifications } from "@/lib/reminders";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { PageWaveBackground } from "@/components/page-wave-background";
import { OwnerPickerSheet } from "@/components/owner-picker-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ArrowLeft,
  Loader2,
  ChevronDown,
  Check,
  Bike,
  Car,
  X,
  FileText,
  Plus,
  Edit3,
  Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface DocumentFormFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (savedDoc: VehicleDocument) => void;
  vehicles: Vehicle[];
  initialData?: VehicleDocument | null;
  defaultVehicleId?: string;
}

export function DocumentFormFullscreen({
  isOpen,
  onClose,
  onSuccess,
  vehicles,
  initialData,
  defaultVehicleId,
}: DocumentFormFullscreenProps) {
  const isEdit = Boolean(initialData && initialData.id);
  const { toast } = useToast();

  const [scope, setScope] = useState<"vehicle" | "owner">("vehicle");
  const [vehicleId, setVehicleId] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [type, setType] = useState("STNK");
  const [expirationDate, setExpirationDate] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bottom Sheets
  const [isUnitSheetOpen, setIsUnitSheetOpen] = useState(false);
  const [isOwnerSheetOpen, setIsOwnerSheetOpen] = useState(false);
  const [isTypeSheetOpen, setIsTypeSheetOpen] = useState(false);

  // Document Categories CRUD State
  const [docCategories, setDocCategories] = useState<DocumentCategory[]>([]);
  const [isCatFormOpen, setIsCatFormOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catNameInput, setCatNameInput] = useState("");

  const loadCategories = async () => {
    const list = await ensureDocumentCategories();
    setDocCategories(list);
  };

  useEffect(() => {
    if (!isOpen) return;
    loadCategories();

    if (initialData) {
      const detectedScope: "vehicle" | "owner" =
        initialData.scope || (initialData.vehicleId ? "vehicle" : "owner");
      setScope(detectedScope);
      setVehicleId(initialData.vehicleId ? initialData.vehicleId.toString() : "");
      setOwnerName(initialData.ownerName || "");
      setType(initialData.type || "STNK");
      setExpirationDate(initialData.expirationDate || "");
      setEstimatedCost(initialData.estimatedCost ? initialData.estimatedCost.toString() : "");
    } else {
      const targetVeh = defaultVehicleId
        ? vehicles.find((v) => v.id?.toString() === defaultVehicleId) || vehicles[0]
        : vehicles[0];
      setScope("vehicle");
      setVehicleId(targetVeh?.id?.toString() || "");
      setOwnerName("");
      setType("STNK");
      setExpirationDate("");
      setEstimatedCost("");
    }
  }, [isOpen, initialData, defaultVehicleId, vehicles]);

  if (!isOpen) return null;

  const selectedVehicle = vehicles.find((v) => v.id?.toString() === vehicleId);

  const openAddCatForm = () => {
    setEditingCatId(null);
    setCatNameInput("");
    setIsCatFormOpen(true);
  };

  const openEditCatForm = (cat: DocumentCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCatId(cat.id || null);
    setCatNameInput(cat.name);
    setIsCatFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catNameInput.trim();
    if (!trimmed) return;

    if (editingCatId) {
      await db.documentCategories.update(editingCatId, { name: trimmed });
      toast({ title: "Jenis dokumen diperbarui" });
    } else {
      await db.documentCategories.add({ name: trimmed });
      toast({ title: "Jenis dokumen ditambahkan" });
    }

    setIsCatFormOpen(false);
    await loadCategories();
  };

  const handleDeleteCategory = async (cat: DocumentCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cat.id) return;
    await db.documentCategories.delete(cat.id);
    if (type === cat.name) {
      setType("");
    }
    toast({ title: "Jenis dokumen dihapus" });
    await loadCategories();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === "vehicle" && !vehicleId) {
      toast({ variant: "destructive", title: "Pilih unit terlebih dahulu" });
      return;
    }
    if (scope === "owner" && !ownerName.trim()) {
      toast({ variant: "destructive", title: "Pilih nama pemilik terlebih dahulu" });
      return;
    }
    if (!type.trim()) {
      toast({ variant: "destructive", title: "Pilih jenis dokumen terlebih dahulu" });
      return;
    }

    try {
      setIsSubmitting(true);

      await new Promise((resolve) => setTimeout(resolve, 350));

      const costVal = estimatedCost.trim() ? parseInt(estimatedCost) || 0 : 0;

      const payload: Omit<VehicleDocument, "id"> = {
        scope,
        vehicleId: scope === "vehicle" ? parseInt(vehicleId) : undefined,
        ownerName: scope === "owner" ? ownerName.trim() : undefined,
        type: type.trim(),
        expirationDate: expirationDate || undefined,
        estimatedCost: costVal > 0 ? costVal : undefined,
      };

      if (isEdit && initialData?.id) {
        await db.documents.update(initialData.id, payload);
        await syncScheduledNotifications();
        toast({ title: "Dokumen berhasil diperbarui" });
        onSuccess({ id: initialData.id, ...payload });
      } else {
        const newId = await db.documents.add(payload as VehicleDocument);
        await syncScheduledNotifications();
        toast({ title: "Dokumen berhasil disimpan" });
        onSuccess({ id: Number(newId), ...payload });
      }

      onClose();
    } catch (err) {
      console.error("Gagal menyimpan dokumen", err);
      toast({
        variant: "destructive",
        title: "Gagal Menyimpan Dokumen",
        description: "Terjadi kesalahan saat menyimpan dokumen.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-24 space-y-4 page-transition overflow-x-clip">
      {/* Background Signature Wave */}
      <PageWaveBackground />

      {/* 1. Sticky Header (Seragam dengan main page & detail page) */}
      <StickyHeader className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-9 h-9 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-[color,background-color,border-color,transform] duration-150 disabled:opacity-50 shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5px]" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
              {isEdit ? "Edit Dokumen" : "Tambah Dokumen"}
            </h1>
          </div>
        </div>
      </StickyHeader>

      {/* 2. Minimalist Form Body */}
      <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
        <div className="space-y-3">
          {/* Pilihan Tipe Target Dokumen: Kendaraan atau Pemilik */}
          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Dokumen Milik</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope("vehicle")}
                className={cn(
                  "h-10 rounded-2xl text-xs font-bold border transition-colors duration-150",
                  scope === "vehicle"
                    ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                )}
              >
                Kendaraan
              </button>
              <button
                type="button"
                onClick={() => setScope("owner")}
                className={cn(
                  "h-10 rounded-2xl text-xs font-bold border transition-colors duration-150",
                  scope === "owner"
                    ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                )}
              >
                Pemilik
              </button>
            </div>
          </div>

          {scope === "vehicle" ? (
            /* Pilih Unit via Bottom Sheet */
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Unit Kendaraan *</Label>
              <button
                type="button"
                onClick={() => setIsUnitSheetOpen(true)}
                className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3.5 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
              >
                {selectedVehicle ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {selectedVehicle.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {selectedVehicle.plate}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Pilih unit...</span>
                )}
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          ) : (
            /* Pilih Nama Pemilik via Bottom Sheet */
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Nama Pemilik *</Label>
              <button
                type="button"
                onClick={() => setIsOwnerSheetOpen(true)}
                className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3.5 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
              >
                {ownerName ? (
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {ownerName}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Pilih atau tambah pemilik...</span>
                )}
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          )}

          {/* Jenis Dokumen via Bottom Sheet (Tanpa tombol pilih terpisah) */}
          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Jenis Dokumen *</Label>
            <button
              type="button"
              onClick={() => {
                setIsCatFormOpen(false);
                setIsTypeSheetOpen(true);
              }}
              className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3.5 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {type ? (
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {type}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Pilih jenis dokumen...</span>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Masa Berlaku (Rapi & Opsional) */}
          <div className="space-y-1">
            <Label htmlFor="doc-exp" className="text-xs font-bold text-slate-700">
              Masa Berlaku (Opsional)
            </Label>
            <div className="relative flex items-center">
              <Input
                id="doc-exp"
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className={cn(
                  "rounded-2xl h-11 px-3.5 text-xs font-semibold border-slate-200 bg-white w-full min-w-0",
                  expirationDate ? "pr-9" : ""
                )}
              />
              {expirationDate && (
                <button
                  type="button"
                  onClick={() => setExpirationDate("")}
                  aria-label="Hapus tanggal masa berlaku"
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-1 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Estimasi Biaya / Pajak (Opsional) */}
          <div className="space-y-1">
            <Label htmlFor="doc-cost" className="text-xs font-bold text-slate-700">
              Estimasi Biaya / Pajak (Rp, Opsional)
            </Label>
            <Input
              id="doc-cost"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min="0"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="Mis. 350000"
              className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
            />
          </div>
        </div>

        {/* 3. Tombol Aksi: Batal & Simpan - Mengikuti scroll layar (TIDAK STICKY) */}
        <div className="grid grid-cols-2 gap-3 pt-2 pb-1">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 rounded-2xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs shadow-xs active:scale-95 transition-[color,background-color,border-color,transform] duration-150"
          >
            Batal
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white font-bold text-xs shadow-md shadow-emerald-950/20 active:scale-95 transition-[color,background-color,border-color,transform] duration-150 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>{isEdit ? "Simpan Perubahan" : "Simpan Dokumen"}</span>
            )}
          </Button>
        </div>
      </form>

      {/* Bottom Sheet: Pilih Unit Kendaraan */}
      <Sheet open={isUnitSheetOpen} onOpenChange={setIsUnitSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-7 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <SheetTitle className="text-sm font-bold text-slate-900">
              Pilih Unit Kendaraan
            </SheetTitle>
          </SheetHeader>

          <div className="mt-3 space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
            {vehicles.map((v) => {
              const isSelected = v.id?.toString() === vehicleId;
              const isCar = v.type === "mobil";
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVehicleId(v.id?.toString() || "");
                    setIsUnitSheetOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-left transition-colors duration-150",
                    isSelected
                      ? "bg-emerald-50/80 text-emerald-900"
                      : "hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                        isCar
                          ? "bg-blue-50 text-blue-700"
                          : "bg-emerald-50 text-emerald-700"
                      )}
                    >
                      {isCar ? <Car className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{v.name}</p>
                      <p className="text-[11px] text-slate-400">{v.plate}</p>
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

      {/* Bottom Sheet: Pilih & Kelola Jenis Dokumen (CRUD seperti Kategori Servis) */}
      <Sheet open={isTypeSheetOpen} onOpenChange={setIsTypeSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-7 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">
                {isCatFormOpen
                  ? editingCatId
                    ? "Edit Jenis Dokumen"
                    : "Tambah Jenis Dokumen"
                  : "Jenis Dokumen"}
              </SheetTitle>
              {!isCatFormOpen && (
                <button
                  type="button"
                  onClick={openAddCatForm}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5px]" />
                  <span>Tambah</span>
                </button>
              )}
            </div>
          </SheetHeader>

          {isCatFormOpen ? (
            <form onSubmit={handleSaveCategory} className="mt-4 space-y-3">
              <div className="space-y-1">
                <Label htmlFor="doc-cat-name" className="text-xs font-bold text-slate-700">
                  Nama Dokumen *
                </Label>
                <Input
                  id="doc-cat-name"
                  value={catNameInput}
                  onChange={(e) => setCatNameInput(e.target.value)}
                  placeholder="Cth: STNK, Pajak Tahunan, SIM C"
                  className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCatFormOpen(false)}
                  className="h-10 rounded-2xl text-xs font-bold border-slate-200"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="h-10 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-xs font-bold"
                >
                  Simpan
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-3 space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
              {docCategories.map((cat) => {
                const isSelected = type === cat.name;
                return (
                  <div
                    key={cat.id ?? cat.name}
                    onClick={() => {
                      setType(cat.name);
                      setIsTypeSheetOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl cursor-pointer transition-colors duration-150",
                      isSelected
                        ? "bg-emerald-50/80 text-emerald-900"
                        : "hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <span className="text-xs font-bold truncate pr-2">{cat.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditCatForm(cat, e)}
                        aria-label={`Edit ${cat.name}`}
                        className="w-9 h-9 rounded-xl bg-slate-100/80 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteCategory(cat, e)}
                        aria-label={`Hapus ${cat.name}`}
                        className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {docCategories.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada jenis dokumen. Tekan + Tambah untuk membuat.
                </p>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <OwnerPickerSheet
        open={isOwnerSheetOpen}
        onOpenChange={setIsOwnerSheetOpen}
        selectedOwner={ownerName}
        onSelectOwner={setOwnerName}
      />

      <BottomNav activeTab="documents" />
    </div>
  );
}
