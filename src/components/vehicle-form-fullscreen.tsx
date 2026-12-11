"use client";

import { useState, useEffect, useRef } from "react";
import { db, Vehicle } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { PageWaveBackground } from "@/components/page-wave-background";
import { OwnerPickerSheet } from "@/components/owner-picker-sheet";
import { compressImageFile } from "@/lib/imageUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Bike,
  Car,
  Camera,
  X,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface VehicleFormFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (savedVehicle: Vehicle) => void;
  initialData?: Vehicle | null; // If provided, Edit Mode; otherwise Add Mode
}

export function VehicleFormFullscreen({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: VehicleFormFullscreenProps) {
  const isEdit = Boolean(initialData && initialData.id);
  const { toast } = useToast();

  // Form States
  const [name, setName] = useState("");
  const [plate, setPlate] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [vinNumber, setVinNumber] = useState("");
  const [engineNumber, setEngineNumber] = useState("");
  const [owner, setOwner] = useState("");
  const [isOwnerSheetOpen, setIsOwnerSheetOpen] = useState(false);
  const [currentOdo, setCurrentOdo] = useState("0");
  const [type, setType] = useState<"motor" | "mobil">("motor");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync Form Values when modal opens or initialData changes
  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setName(initialData.name || "");
      setPlate(initialData.plate || "");
      setBrand(initialData.brand || "");
      setModel(initialData.model || "");
      setYear(initialData.year ? initialData.year.toString() : "");
      setVinNumber(initialData.vin_number || "");
      setEngineNumber(initialData.engine_number || "");
      setOwner(initialData.owner || "");
      setCurrentOdo((initialData.lastOdometer || 0).toString());
      setType((initialData.type as "motor" | "mobil") || "motor");
      setImageUrl(initialData.imageUrl || "");
    } else {
      // Reset for Add mode
      setName("");
      setPlate("");
      setBrand("");
      setModel("");
      setYear("");
      setVinNumber("");
      setEngineNumber("");
      setOwner("");
      setCurrentOdo("0");
      setType("motor");
      setImageUrl("");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      toast({ variant: "destructive", title: "Gagal membaca foto" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !plate.trim()) {
      toast({
        variant: "destructive",
        title: "Data Belum Lengkap",
        description: "Nama unit dan nomor plat wajib diisi.",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      const odoNumber = Math.max(0, parseInt(currentOdo) || 0);
      const yearNumber = year.trim() ? parseInt(year) : undefined;

      // Small realistic delay so user sees smooth loading animation
      await new Promise((resolve) => setTimeout(resolve, 350));

      const vehicleData: Omit<Vehicle, "id"> = {
        name: name.trim(),
        plate: plate.trim().toUpperCase(),
        brand: brand.trim() || undefined,
        model: model.trim() || undefined,
        year: yearNumber,
        vin_number: vinNumber.trim().toUpperCase() || undefined,
        engine_number: engineNumber.trim().toUpperCase() || undefined,
        owner: owner.trim() || undefined,
        lastOdometer: odoNumber,
        type,
        imageUrl: imageUrl || undefined,
      };

      if (isEdit && initialData?.id) {
        await db.vehicles.update(initialData.id, vehicleData);
        const updated: Vehicle = { id: initialData.id, ...vehicleData };
        toast({
          title: "Unit Berhasil Diperbarui",
          description: updated.name,
        });
        onSuccess(updated);
      } else {
        const newId = await db.vehicles.add(vehicleData as Vehicle);
        const created: Vehicle = { id: Number(newId), ...vehicleData };
        toast({
          title: "Unit Berhasil Ditambahkan",
          description: created.name,
        });
        onSuccess(created);
      }

      onClose();
    } catch (err) {
      console.error("Gagal menyimpan unit", err);
      toast({
        variant: "destructive",
        title: "Gagal Menyimpan Data",
        description: "Terjadi kesalahan saat menyimpan kendaraan ke database.",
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
              {isEdit ? "Edit Unit" : "Tambah Unit"}
            </h1>
            {isEdit && initialData?.plate && (
              <p className="text-[11px] font-mono font-medium text-slate-400">
                {initialData.plate}
              </p>
            )}
          </div>
        </div>
      </StickyHeader>

      {/* 2. Minimalist Form Body */}
      <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
        {/* Foto Unit Minimalis */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-700">Foto Unit (Opsional)</Label>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="relative aspect-video w-full rounded-3xl bg-slate-50/80 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center cursor-pointer overflow-hidden group hover:border-emerald-400 transition-colors shadow-xs"
          >
            {imageUrl ? (
              <>
                <Image src={imageUrl} alt="Preview" fill className="object-cover" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImageUrl("");
                  }}
                  className="absolute top-2.5 right-2.5 bg-slate-900/75 hover:bg-slate-900 text-white p-1.5 rounded-full backdrop-blur-xs transition-colors"
                  aria-label="Hapus Foto"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <Camera className="w-6 h-6 text-slate-300 mb-1 group-hover:text-emerald-600 transition-colors" />
                <span className="text-[11px] font-semibold text-slate-500">
                  Unggah Foto Unit
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  Format JPG atau PNG
                </span>
              </>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handlePhotoUpload}
          />
        </div>

        {/* Tipe Kendaraan Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-700">Tipe Kendaraan</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("motor")}
              className={cn(
                "py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all",
                type === "motor"
                  ? "bg-[#0B2F1B] border-[#0B2F1B] text-white shadow-xs"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
            >
              <Bike className="w-4 h-4 stroke-[2.2px]" />
              <span>Motor</span>
            </button>
            <button
              type="button"
              onClick={() => setType("mobil")}
              className={cn(
                "py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all",
                type === "mobil"
                  ? "bg-[#0B2F1B] border-[#0B2F1B] text-white shadow-xs"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
            >
              <Car className="w-4 h-4 stroke-[2.2px]" />
              <span>Mobil</span>
            </button>
          </div>
        </div>

        {/* Section: Identitas Pokok */}
        <div className="bg-white border border-slate-100 rounded-3xl p-4 space-y-3 shadow-xs">
          <h2 className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
            Identitas Utama
          </h2>

          {/* Nama Unit (Nickname) */}
          <div className="space-y-1">
            <Label htmlFor="form-name" className="text-xs font-bold text-slate-700">
              Nama Unit <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="form-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Honda PCX 160"
              className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
              required
            />
          </div>

          {/* Nomor Plat */}
          <div className="space-y-1">
            <Label htmlFor="form-plate" className="text-xs font-bold text-slate-700">
              Nomor Plat <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="form-plate"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="KT 666 UY"
              className="rounded-2xl h-11 text-xs uppercase font-mono font-bold border-slate-200"
              required
            />
          </div>

          {/* Odometer */}
          <div className="space-y-1">
            <Label htmlFor="form-odo" className="text-xs font-bold text-slate-700">
              Odometer Terkini (km) <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="form-odo"
              type="number"
              min="0"
              value={currentOdo}
              onChange={(e) => setCurrentOdo(e.target.value)}
              placeholder="0"
              className="rounded-2xl h-11 text-xs font-bold font-mono border-slate-200"
              required
            />
          </div>
        </div>

        {/* Section: Spesifikasi Kendaraan */}
        <div className="bg-white border border-slate-100 rounded-3xl p-4 space-y-3 shadow-xs">
          <h2 className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
            Spesifikasi Kendaraan
          </h2>

          {/* Merek & Model */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="form-brand" className="text-xs font-bold text-slate-700">
                Merek
              </Label>
              <Input
                id="form-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Honda / Toyota"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="form-model" className="text-xs font-bold text-slate-700">
                Model / Tipe
              </Label>
              <Input
                id="form-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="PCX 160 ABS"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
              />
            </div>
          </div>

          {/* Tahun & Pemilik */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="form-year" className="text-xs font-bold text-slate-700">
                Tahun
              </Label>
              <Input
                id="form-year"
                type="number"
                min="1980"
                max={new Date().getFullYear() + 1}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2023"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Pemilik
              </Label>
              <button
                type="button"
                onClick={() => setIsOwnerSheetOpen(true)}
                className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
              >
                {owner ? (
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {owner}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 truncate">Pilih pemilik...</span>
                )}
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </div>

          {/* Nomor Rangka (VIN) */}
          <div className="space-y-1">
            <Label htmlFor="form-vin" className="text-xs font-bold text-slate-700">
              Nomor Rangka (VIN)
            </Label>
            <Input
              id="form-vin"
              value={vinNumber}
              onChange={(e) => setVinNumber(e.target.value)}
              placeholder="MH1KF5118PK123456"
              className="rounded-2xl h-11 text-xs font-mono uppercase font-semibold border-slate-200"
            />
          </div>

          {/* Nomor Mesin */}
          <div className="space-y-1">
            <Label htmlFor="form-engine" className="text-xs font-bold text-slate-700">
              Nomor Mesin
            </Label>
            <Input
              id="form-engine"
              value={engineNumber}
              onChange={(e) => setEngineNumber(e.target.value)}
              placeholder="KF51E1123456"
              className="rounded-2xl h-11 text-xs font-mono uppercase font-semibold border-slate-200"
            />
          </div>
        </div>

        {/* 3. Tombol Aksi: Batal & Simpan - Ikut sesuai scroll layar (TIDAK STICKY) */}
        <div className="grid grid-cols-2 gap-3 pt-2 pb-1">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 rounded-2xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs shadow-xs active:scale-95 transition-all"
          >
            Batal
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white font-bold text-xs shadow-md shadow-emerald-950/20 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>{isEdit ? "Simpan Perubahan" : "Simpan Unit"}</span>
            )}
          </Button>
        </div>
      </form>

      <OwnerPickerSheet
        open={isOwnerSheetOpen}
        onOpenChange={setIsOwnerSheetOpen}
        selectedOwner={owner}
        onSelectOwner={setOwner}
        allowClear
      />

      {/* 4. BottomNav Tetap Selalu Muncul & Aktif */}
      <BottomNav activeTab="vehicles" />
    </div>
  );
}
