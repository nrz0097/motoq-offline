"use client";

import { useState, useEffect } from "react";
import { db, Vehicle, FuelLog, FuelType, ensureFuelTypes } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  Fuel,
  Plus,
  Edit3,
  Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface FuelLogFormFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (savedLog: FuelLog) => void;
  vehicles: Vehicle[];
  initialData?: FuelLog | null;
  defaultVehicleId?: string;
}

export function FuelLogFormFullscreen({
  isOpen,
  onClose,
  onSuccess,
  vehicles,
  initialData,
  defaultVehicleId,
}: FuelLogFormFullscreenProps) {
  const isEdit = Boolean(initialData && initialData.id);
  const { toast } = useToast();

  const [vehicleId, setVehicleId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [odometer, setOdometer] = useState("");
  const [selectedFuelTypeName, setSelectedFuelTypeName] = useState("");
  const [liters, setLiters] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [isFullTank, setIsFullTank] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bottom Sheets
  const [isUnitSheetOpen, setIsUnitSheetOpen] = useState(false);
  const [isFuelTypeSheetOpen, setIsFuelTypeSheetOpen] = useState(false);

  // Fuel Type CRUD
  const [fuelTypes, setFuelTypes] = useState<FuelType[]>([]);
  const [isFuelTypeFormOpen, setIsFuelTypeFormOpen] = useState(false);
  const [editingFuelType, setEditingFuelType] = useState<FuelType | null>(null);
  const [ftNameInput, setFtNameInput] = useState("");
  const [ftPriceInput, setFtPriceInput] = useState("");

  const loadFuelTypes = async () => {
    const list = await ensureFuelTypes();
    setFuelTypes(list);
    return list;
  };

  useEffect(() => {
    if (!isOpen) return;
    const init = async () => {
      const ftList = await loadFuelTypes();
      if (initialData) {
        setVehicleId(initialData.vehicleId.toString());
        setDate(initialData.date || new Date().toISOString().split("T")[0]);
        setOdometer(initialData.odometer.toString());
        setSelectedFuelTypeName(initialData.fuelType || ftList[0]?.name || "");
        setLiters(initialData.liters.toString());
        setTotalCost(initialData.totalCost ? initialData.totalCost.toString() : "");
        setIsFullTank(Boolean(initialData.isFullTank));
      } else {
        const targetVeh = defaultVehicleId
          ? vehicles.find((v) => v.id?.toString() === defaultVehicleId) || vehicles[0]
          : vehicles[0];
        setVehicleId(targetVeh?.id?.toString() || "");
        setDate(new Date().toISOString().split("T")[0]);
        setOdometer((targetVeh?.lastOdometer || 0).toString());
        setSelectedFuelTypeName(ftList[0]?.name || "");
        setLiters("");
        setTotalCost("");
        setIsFullTank(false);
      }
    };
    init();
  }, [isOpen, initialData, defaultVehicleId, vehicles]);

  if (!isOpen) return null;

  const selectedVehicle = vehicles.find((v) => v.id?.toString() === vehicleId);
  const activeFuelType = fuelTypes.find((ft) => ft.name === selectedFuelTypeName);

  const handleSelectVehicle = (v: Vehicle) => {
    setVehicleId(v.id?.toString() || "");
    setOdometer((v.lastOdometer || 0).toString());
    setIsUnitSheetOpen(false);
  };

  const handleSelectFuelType = (ft: FuelType) => {
    setSelectedFuelTypeName(ft.name);
    if (ft.pricePerLiter > 0) {
      const lVal = parseFloat(liters.replace(",", "."));
      const cVal = parseInt(totalCost, 10);
      if (!isNaN(lVal) && lVal > 0) {
        setTotalCost(Math.round(lVal * ft.pricePerLiter).toString());
      } else if (!isNaN(cVal) && cVal > 0) {
        setLiters((cVal / ft.pricePerLiter).toFixed(2));
      }
    }
    setIsFuelTypeSheetOpen(false);
  };

  const handleLitersChange = (val: string) => {
    setLiters(val);
    const lVal = parseFloat(val.replace(",", "."));
    if (activeFuelType && activeFuelType.pricePerLiter > 0) {
      if (!isNaN(lVal) && lVal > 0) {
        setTotalCost(Math.round(lVal * activeFuelType.pricePerLiter).toString());
      } else if (!val.trim()) {
        setTotalCost("");
      }
    }
  };

  const handleCostChange = (val: string) => {
    setTotalCost(val);
    const cVal = parseInt(val, 10);
    if (activeFuelType && activeFuelType.pricePerLiter > 0) {
      if (!isNaN(cVal) && cVal > 0) {
        setLiters((cVal / activeFuelType.pricePerLiter).toFixed(2));
      } else if (!val.trim()) {
        setLiters("");
      }
    }
  };

  const openAddFuelTypeForm = () => {
    setEditingFuelType(null);
    setFtNameInput("");
    setFtPriceInput("");
    setIsFuelTypeFormOpen(true);
  };

  const openEditFuelTypeForm = (ft: FuelType, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFuelType(ft);
    setFtNameInput(ft.name);
    setFtPriceInput(ft.pricePerLiter.toString());
    setIsFuelTypeFormOpen(true);
  };

  const handleSaveFuelType = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = ftNameInput.trim();
    const price = parseInt(ftPriceInput, 10) || 0;
    if (!name || price <= 0) {
      toast({ variant: "destructive", title: "Isi nama dan harga per liter dengan benar" });
      return;
    }

    if (editingFuelType?.id) {
      const oldName = editingFuelType.name;
      await db.fuelTypes.update(editingFuelType.id, { name, pricePerLiter: price });
      if (selectedFuelTypeName === oldName) {
        setSelectedFuelTypeName(name);
      }
      toast({ title: "Harga BBM diperbarui" });
    } else {
      await db.fuelTypes.add({ name, pricePerLiter: price });
      setSelectedFuelTypeName(name);
      toast({ title: "Tipe BBM ditambahkan" });
    }

    setIsFuelTypeFormOpen(false);
    await loadFuelTypes();
  };

  const handleDeleteFuelType = async (ft: FuelType, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!ft.id) return;
    await db.fuelTypes.delete(ft.id);
    if (selectedFuelTypeName === ft.name) {
      setSelectedFuelTypeName("");
    }
    toast({ title: "Tipe BBM dihapus" });
    await loadFuelTypes();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const vId = parseInt(vehicleId, 10);
    const odoVal = parseInt(odometer, 10);
    const literVal = parseFloat(liters.replace(",", "."));
    const costVal = totalCost.trim() ? parseInt(totalCost, 10) || 0 : 0;

    if (isNaN(vId) || isNaN(odoVal) || odoVal < 0 || isNaN(literVal) || literVal <= 0) {
      toast({
        variant: "destructive",
        title: "Data BBM Tidak Valid",
        description: "Pilih unit serta isi odometer dan jumlah liter dengan benar.",
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await new Promise((resolve) => setTimeout(resolve, 250));

      const payload: Omit<FuelLog, "id"> = {
        vehicleId: vId,
        date,
        odometer: odoVal,
        liters: literVal,
        totalCost: costVal > 0 ? costVal : undefined,
        fuelType: activeFuelType?.name || undefined,
        pricePerLiter: activeFuelType?.pricePerLiter || undefined,
        isFullTank,
      };

      if (isEdit && initialData?.id) {
        await db.fuelLogs.update(initialData.id, payload);
        if (selectedVehicle && odoVal > (selectedVehicle.lastOdometer || 0)) {
          await db.vehicles.update(vId, {
            lastOdometer: odoVal,
            lastOdometerUpdatedAt: new Date().toISOString(),
          });
        }
        toast({ title: "Catatan BBM diperbarui" });
        onSuccess({ id: initialData.id, ...payload });
      } else {
        const newId = await db.fuelLogs.add(payload as FuelLog);
        if (selectedVehicle && odoVal > (selectedVehicle.lastOdometer || 0)) {
          await db.vehicles.update(vId, {
            lastOdometer: odoVal,
            lastOdometerUpdatedAt: new Date().toISOString(),
          });
        }

        toast({ title: "Catatan BBM disimpan" });
        onSuccess({ id: Number(newId), ...payload });
      }
      onClose();
    } catch {
      toast({ variant: "destructive", title: "Gagal menyimpan catatan BBM" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-24 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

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
              {isEdit ? "Edit Catatan BBM" : "Catat Pengisian BBM"}
            </h1>
          </div>
        </div>
      </StickyHeader>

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

          {/* Tanggal & Odometer */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="bbm-fs-date" className="text-xs font-bold text-slate-700">
                Tanggal *
              </Label>
              <Input
                id="bbm-fs-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="bbm-fs-odo" className="text-xs font-bold text-slate-700">
                Odometer (km) *
              </Label>
              <Input
                id="bbm-fs-odo"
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
                placeholder="12450"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Tipe Bahan Bakar via Bottom Sheet (Bisa Tambah/Edit Harga/Hapus) */}
          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Tipe Bahan Bakar</Label>
            <button
              type="button"
              onClick={() => {
                setIsFuelTypeFormOpen(false);
                setIsFuelTypeSheetOpen(true);
              }}
              className="w-full h-11 rounded-2xl border border-slate-200 bg-white px-3.5 flex items-center justify-between text-left hover:border-slate-300 transition-colors duration-150"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Fuel className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {activeFuelType ? (
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {activeFuelType.name}{" "}
                    <span className="text-slate-400 font-medium">
                      (Rp {activeFuelType.pricePerLiter.toLocaleString("id-ID")}/L)
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Pilih tipe BBM atau atur harga...</span>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Jumlah (Liter) & Biaya (Rp) */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="bbm-fs-liters" className="text-xs font-bold text-slate-700">
                Jumlah (Liter) *
              </Label>
              <Input
                id="bbm-fs-liters"
                type="number"
                step="0.01"
                inputMode="decimal"
                min="0.1"
                value={liters}
                onChange={(e) => handleLitersChange(e.target.value)}
                placeholder="Mis. 4.5"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="bbm-fs-cost" className="text-xs font-bold text-slate-700">
                Biaya (Rp)
              </Label>
              <Input
                id="bbm-fs-cost"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={totalCost}
                onChange={(e) => handleCostChange(e.target.value)}
                placeholder="Mis. 50000"
                className="rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* Toggle Isi Penuh (Default Off) */}
          <div className="flex items-center justify-between rounded-2xl bg-white border border-slate-200/80 px-3.5 py-3">
            <div>
              <p className="text-xs font-bold text-slate-800">Isi Penuh (Full Tank)</p>
              <p className="text-[11px] text-slate-400">
                Aktifkan jika mengisi sampai penuh untuk hitung km/L
              </p>
            </div>
            <Switch checked={isFullTank} onCheckedChange={setIsFullTank} />
          </div>
        </div>

        {/* Tombol Aksi */}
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
              <span>{isEdit ? "Simpan Perubahan" : "Simpan BBM"}</span>
            )}
          </Button>
        </div>
      </form>

      {/* Bottom Sheet: Pilih Unit */}
      <Sheet open={isUnitSheetOpen} onOpenChange={setIsUnitSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <SheetTitle className="text-sm font-bold text-slate-900">Pilih Unit Kendaraan</SheetTitle>
          </SheetHeader>
          <div className="pt-3 space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
            {vehicles.map((v) => {
              const isSelected = v.id?.toString() === vehicleId;
              const isCar = v.type === "mobil";
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVehicle(v)}
                  className={cn(
                    "w-full p-3 rounded-2xl border flex items-center justify-between text-left transition-colors duration-150",
                    isSelected
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-white border-slate-100 hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                        isSelected
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {isCar ? <Car className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{v.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {v.plate} • {(v.lastOdometer || 0).toLocaleString("id-ID")} km
                      </p>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      {/* Bottom Sheet: Pilih & Atur Harga Tipe Bahan Bakar */}
      <Sheet open={isFuelTypeSheetOpen} onOpenChange={setIsFuelTypeSheetOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

          <SheetHeader className="text-left pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="text-sm font-bold text-slate-900">
                {isFuelTypeFormOpen
                  ? editingFuelType
                    ? "Edit Harga BBM"
                    : "Tambah Tipe BBM"
                  : "Tipe & Harga BBM"}
              </SheetTitle>
              {!isFuelTypeFormOpen && (
                <button
                  type="button"
                  onClick={openAddFuelTypeForm}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              )}
            </div>
          </SheetHeader>

          {isFuelTypeFormOpen ? (
            <form onSubmit={handleSaveFuelType} className="pt-4 space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Nama Tipe BBM</Label>
                <Input
                  value={ftNameInput}
                  onChange={(e) => setFtNameInput(e.target.value)}
                  placeholder="Mis. Pertamax"
                  className="rounded-2xl h-11 text-xs font-semibold"
                  autoFocus
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Harga per Liter (Rp)</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={ftPriceInput}
                  onChange={(e) => setFtPriceInput(e.target.value)}
                  placeholder="Mis. 16300"
                  className="rounded-2xl h-11 text-xs font-semibold"
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFuelTypeFormOpen(false)}
                  className="flex-1 h-10 rounded-xl text-xs font-bold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="flex-1 h-10 rounded-xl text-xs font-bold bg-[#0B2F1B] hover:bg-[#072012] text-white"
                >
                  Simpan
                </Button>
              </div>
            </form>
          ) : (
            <div className="pt-3 space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
              {fuelTypes.map((ft) => {
                const isSelected = selectedFuelTypeName === ft.name;
                return (
                  <div
                    key={ft.id}
                    onClick={() => handleSelectFuelType(ft)}
                    className={cn(
                      "w-full p-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150",
                      isSelected
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-white border-slate-100 hover:bg-slate-50"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{ft.name}</p>
                      <p className="text-[11px] font-semibold text-amber-700">
                        Rp {ft.pricePerLiter.toLocaleString("id-ID")} / liter
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 mr-1" />}
                      <button
                        type="button"
                        onClick={(e) => openEditFuelTypeForm(ft, e)}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        aria-label="Edit harga BBM"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFuelType(ft, e)}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        aria-label="Hapus tipe BBM"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <BottomNav activeTab="other" />
    </div>
  );
}

