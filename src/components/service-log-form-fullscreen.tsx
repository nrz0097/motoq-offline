"use client";

import { useState, useEffect } from "react";
import {
  db,
  ServiceLog,
  Vehicle,
  ServiceCategory,
  ensureServiceCategories,
} from "@/lib/db";
import { syncScheduledNotifications } from "@/lib/reminders";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Plus,
  Edit3,
  Trash2,
  Tag,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ServiceLogFormFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (savedLog: ServiceLog) => void;
  vehicles: Vehicle[];
  initialData?: ServiceLog | null;
  defaultVehicleId?: string;
}

export function ServiceLogFormFullscreen({
  isOpen,
  onClose,
  onSuccess,
  vehicles,
  initialData,
  defaultVehicleId,
}: ServiceLogFormFullscreenProps) {
  const isEdit = Boolean(initialData && initialData.id);
  const { toast } = useToast();

  // Main Form State
  const [vehicleId, setVehicleId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [odometer, setOdometer] = useState("");
  const [selectedCategoryName, setSelectedCategoryName] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState("");
  const [nextInterval, setNextInterval] = useState("4000");
  const [timeIntervalMonths, setTimeIntervalMonths] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bottom Sheet States
  const [isUnitSheetOpen, setIsUnitSheetOpen] = useState(false);
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);

  // Categories CRUD State
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [catNameInput, setCatNameInput] = useState("");
  const [catIntervalInput, setCatIntervalInput] = useState("4000");

  const loadCategories = async () => {
    const list = await ensureServiceCategories();
    setCategories(list);
  };

  useEffect(() => {
    if (!isOpen) return;
    loadCategories();

    if (initialData) {
      setVehicleId(initialData.vehicleId.toString());
      setDate(initialData.date || new Date().toISOString().split("T")[0]);
      setOdometer(initialData.odometer.toString());
      setDescription(initialData.description || "");
      setSelectedCategoryName("");
      setCost(initialData.cost ? initialData.cost.toString() : "");
      setNextInterval((initialData.nextInterval || 4000).toString());
      setTimeIntervalMonths(
        initialData.timeIntervalMonths ? initialData.timeIntervalMonths.toString() : ""
      );
    } else {
      const targetVeh = defaultVehicleId
        ? vehicles.find((v) => v.id?.toString() === defaultVehicleId) || vehicles[0]
        : vehicles[0];
      setVehicleId(targetVeh?.id?.toString() || "");
      setDate(new Date().toISOString().split("T")[0]);
      setOdometer(targetVeh?.lastOdometer?.toString() || "");
      setSelectedCategoryName("");
      setDescription("");
      setCost("");
      setNextInterval("4000");
      setTimeIntervalMonths("");
    }
  }, [isOpen, initialData, defaultVehicleId, vehicles]);

  if (!isOpen) return null;

  const selectedVehicle = vehicles.find((v) => v.id?.toString() === vehicleId);

  const handleSelectVehicle = (v: Vehicle) => {
    const idStr = v.id?.toString() || "";
    setVehicleId(idStr);
    if (!isEdit) {
      setOdometer(v.lastOdometer?.toString() || "0");
    }
    setIsUnitSheetOpen(false);
  };

  const handleSelectCategory = (cat: ServiceCategory) => {
    setSelectedCategoryName(cat.name);
    setNextInterval(cat.defaultInterval.toString());
    setDescription((prev) => {
      const current = prev.trim();
      if (!current) return cat.name;
      if (current.toLowerCase().includes(cat.name.toLowerCase())) return prev;
      return `${current}, ${cat.name}`;
    });
    setIsCategorySheetOpen(false);
  };

  const openAddCategoryForm = () => {
    setEditingCategoryId(null);
    setCatNameInput("");
    setCatIntervalInput("4000");
    setIsCategoryFormOpen(true);
  };

  const openEditCategoryForm = (cat: ServiceCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCategoryId(cat.id || null);
    setCatNameInput(cat.name);
    setCatIntervalInput(cat.defaultInterval.toString());
    setIsCategoryFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = catNameInput.trim();
    const intervalNum = Math.max(500, parseInt(catIntervalInput) || 4000);
    if (!trimmedName) return;

    if (editingCategoryId) {
      await db.serviceCategories.update(editingCategoryId, {
        name: trimmedName,
        defaultInterval: intervalNum,
      });
      toast({ title: "Kategori diperbarui" });
    } else {
      await db.serviceCategories.add({
        name: trimmedName,
        defaultInterval: intervalNum,
      });
      toast({ title: "Kategori ditambahkan" });
    }

    setIsCategoryFormOpen(false);
    await loadCategories();
  };

  const handleDeleteCategory = async (cat: ServiceCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cat.id) return;
    await db.serviceCategories.delete(cat.id);
    if (selectedCategoryName === cat.name) {
      setSelectedCategoryName("");
    }
    toast({ title: "Kategori dihapus" });
    await loadCategories();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId) {
      toast({ variant: "destructive", title: "Pilih unit terlebih dahulu" });
      return;
    }

    try {
      setIsSubmitting(true);

      const vId = parseInt(vehicleId);
      const odo = parseInt(odometer) || 0;
      const interval = parseInt(nextInterval) || 4000;
      const timeMonthsVal = timeIntervalMonths.trim() ? parseInt(timeIntervalMonths) || 0 : 0;
      const costVal = cost.trim() ? parseInt(cost) || 0 : 0;

      await new Promise((resolve) => setTimeout(resolve, 350));

      const payload: Omit<ServiceLog, "id"> = {
        vehicleId: vId,
        odometer: odo,
        date,
        description: description.trim(),
        nextInterval: interval,
        timeIntervalMonths: timeMonthsVal > 0 ? timeMonthsVal : undefined,
        cost: costVal > 0 ? costVal : undefined,
      };

      if (isEdit && initialData?.id) {
        await db.serviceLogs.update(initialData.id, payload);
        const selectedVeh = vehicles.find((v) => v.id === vId);
        if (selectedVeh && odo > (selectedVeh.lastOdometer || 0)) {
          await db.vehicles.update(vId, { lastOdometer: odo });
        }
        await syncScheduledNotifications();
        toast({ title: "Catatan Servis Diperbarui" });
        onSuccess({ id: initialData.id, ...payload });
      } else {
        const newId = await db.serviceLogs.add(payload as ServiceLog);
        const selectedVeh = vehicles.find((v) => v.id === vId);
        if (selectedVeh && odo > (selectedVeh.lastOdometer || 0)) {
          await db.vehicles.update(vId, { lastOdometer: odo });
        }
        toast({ title: "Catatan Servis Tersimpan" });
        onSuccess({ id: Number(newId), ...payload });
      }

      onClose();
    } catch (err) {
      console.error("Gagal menyimpan catatan servis", err);
      toast({
        variant: "destructive",
        title: "Gagal Menyimpan Data",
        description: "Terjadi kesalahan saat menyimpan catatan servis.",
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
              {isEdit ? "Edit Servis" : "Catat Servis"}
            </h1>
          </div>
        </div>
      </StickyHeader>

      {/* 2. Minimalist Form Body */}
      <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
        <div className="space-y-3">
          {/* Pilih Unit via Bottom Sheet */}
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

          {/* Tanggal (Native platform picker) & Odometer (Numeric Keyboard) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="srv-date" className="text-xs font-bold text-slate-700">
                Tanggal *
              </Label>
              <Input
                id="srv-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white w-full min-w-0"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="srv-odo" className="text-xs font-bold text-slate-700">
                Odometer (km) *
              </Label>
              <Input
                id="srv-odo"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  requestAnimationFrame(() => el.select());
                }}
                placeholder="12500"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Kategori Servis via Bottom Sheet */}
          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Kategori Servis</Label>
            <button
              type="button"
              onClick={() => {
                setIsCategoryFormOpen(false);
                setIsCategorySheetOpen(true);
              }}
              className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3.5 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {selectedCategoryName ? (
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {selectedCategoryName}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Pilih atau kelola kategori...</span>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Rincian Pekerjaan */}
          <div className="space-y-1">
            <Label htmlFor="srv-desc" className="text-xs font-bold text-slate-700">
              Rincian Pekerjaan / Part *
            </Label>
            <Textarea
              id="srv-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cth: Ganti oli mesin, bersihkan CVT..."
              rows={3}
              className="rounded-2xl text-xs font-medium border-slate-200 bg-white"
              required
            />
          </div>

          {/* Biaya (default '-') & Interval Berikut (Numeric Keyboard) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="srv-cost" className="text-xs font-bold text-slate-700">
                Biaya (Rp)
              </Label>
              <Input
                id="srv-cost"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="-"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="srv-interval" className="text-xs font-bold text-slate-700">
                Interval Berikut (km) *
              </Label>
              <Input
                id="srv-interval"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="500"
                step="500"
                value={nextInterval}
                onChange={(e) => setNextInterval(e.target.value)}
                placeholder="4000"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Interval Waktu (Bulan - Opsional) */}
          <div className="space-y-1.5">
            <Label htmlFor="srv-time-months" className="text-xs font-bold text-slate-700">
              Interval Waktu (Bulan, Opsional)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="srv-time-months"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                max="60"
                value={timeIntervalMonths}
                onChange={(e) => setTimeIntervalMonths(e.target.value)}
                placeholder="Mis. 3"
                className="rounded-2xl h-10 text-xs font-semibold border-slate-200 bg-white flex-1"
              />
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    setTimeIntervalMonths((prev) => (prev === String(m) ? "" : String(m)))
                  }
                  className={cn(
                    "px-2.5 h-10 rounded-2xl text-[11px] font-bold border transition-colors shrink-0",
                    timeIntervalMonths === String(m)
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  )}
                >
                  {m} Bln
                </button>
              ))}
            </div>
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
              <span>{isEdit ? "Simpan Perubahan" : "Simpan Servis"}</span>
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
                  onClick={() => handleSelectVehicle(v)}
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
                      <p className="text-[11px] text-slate-400">
                        {v.plate} • {(v.lastOdometer || 0).toLocaleString("id-ID")} km
                      </p>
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

      {/* Bottom Sheet: Pilih & Kelola Kategori Servis */}
      <Sheet open={isCategorySheetOpen} onOpenChange={setIsCategorySheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-7 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">
                {isCategoryFormOpen
                  ? editingCategoryId
                    ? "Edit Kategori"
                    : "Tambah Kategori"
                  : "Kategori Servis"}
              </SheetTitle>
              {!isCategoryFormOpen && (
                <button
                  type="button"
                  onClick={openAddCategoryForm}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5px]" />
                  <span>Tambah</span>
                </button>
              )}
            </div>
          </SheetHeader>

          {isCategoryFormOpen ? (
            <form onSubmit={handleSaveCategory} className="mt-4 space-y-3">
              <div className="space-y-1">
                <Label htmlFor="cat-name" className="text-xs font-bold text-slate-700">
                  Nama Kategori *
                </Label>
                <Input
                  id="cat-name"
                  value={catNameInput}
                  onChange={(e) => setCatNameInput(e.target.value)}
                  placeholder="Cth: Ganti Oli Mesin"
                  className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cat-interval" className="text-xs font-bold text-slate-700">
                  Interval Berikutnya (km) *
                </Label>
                <Input
                  id="cat-interval"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="500"
                  step="500"
                  value={catIntervalInput}
                  onChange={(e) => setCatIntervalInput(e.target.value)}
                  placeholder="4000"
                  className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCategoryFormOpen(false)}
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
              {categories.map((cat) => {
                const isSelected = selectedCategoryName === cat.name;
                return (
                  <div
                    key={cat.id ?? cat.name}
                    onClick={() => handleSelectCategory(cat)}
                    className={cn(
                      "w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl cursor-pointer transition-colors duration-150",
                      isSelected
                        ? "bg-emerald-50/80 text-emerald-900"
                        : "hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold truncate">{cat.name}</p>
                      <p className="text-[11px] text-slate-400">
                        Interval +{cat.defaultInterval.toLocaleString("id-ID")} km
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditCategoryForm(cat, e)}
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

              {categories.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada kategori. Tekan + Tambah untuk membuat.
                </p>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 4. BottomNav Tetap Muncul */}
      <BottomNav />
    </div>
  );
}
