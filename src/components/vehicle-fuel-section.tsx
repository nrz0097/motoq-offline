"use client";

import { useState, useMemo } from "react";
import { db, FuelLog, Vehicle } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Fuel, Plus, Trash2 } from "lucide-react";

interface VehicleFuelSectionProps {
  vehicle: Vehicle;
  fuelLogs: FuelLog[];
  onUpdated: () => void;
}

export function VehicleFuelSection({
  vehicle,
  fuelLogs,
  onUpdated,
}: VehicleFuelSectionProps) {
  const { toast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [odometer, setOdometer] = useState("");
  const [liters, setLiters] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [isFullTank, setIsFullTank] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const sortedDesc = useMemo(
    () =>
      [...fuelLogs].sort((a, b) => {
        if (b.odometer !== a.odometer) return b.odometer - a.odometer;
        return b.date.localeCompare(a.date);
      }),
    [fuelLogs]
  );

  const { avgKmPerLiter, totalFuelCost } = useMemo(() => {
    const costSum = fuelLogs.reduce((sum, l) => sum + (l.totalCost || 0), 0);

    // Hitung efisiensi km/L antar pengisian full tank yang berurutan
    const sortedAsc = [...fuelLogs].sort((a, b) => a.odometer - b.odometer);
    let distSum = 0;
    let literSum = 0;
    let lastFullOdo: number | null = null;
    let accumLitersSinceFull = 0;

    for (const log of sortedAsc) {
      if (lastFullOdo !== null) {
        accumLitersSinceFull += log.liters || 0;
        if (log.isFullTank && log.odometer > lastFullOdo && accumLitersSinceFull > 0) {
          distSum += log.odometer - lastFullOdo;
          literSum += accumLitersSinceFull;
          lastFullOdo = log.odometer;
          accumLitersSinceFull = 0;
        }
      } else if (log.isFullTank) {
        lastFullOdo = log.odometer;
        accumLitersSinceFull = 0;
      }
    }

    const avg = literSum > 0 ? distSum / literSum : null;
    return { avgKmPerLiter: avg, totalFuelCost: costSum };
  }, [fuelLogs]);

  const openModal = () => {
    setDate(new Date().toISOString().split("T")[0]);
    setOdometer((vehicle.lastOdometer || 0).toString());
    setLiters("");
    setTotalCost("");
    setIsFullTank(true);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicle.id) return;

    const odoVal = parseInt(odometer, 10);
    const literVal = parseFloat(liters.replace(",", "."));
    const costVal = totalCost.trim() ? parseInt(totalCost, 10) || 0 : 0;

    if (isNaN(odoVal) || odoVal < 0 || isNaN(literVal) || literVal <= 0) {
      toast({
        variant: "destructive",
        title: "Data BBM Tidak Valid",
        description: "Isi odometer dan jumlah liter dengan benar.",
      });
      return;
    }

    try {
      setIsSaving(true);
      await db.fuelLogs.add({
        vehicleId: vehicle.id,
        date,
        odometer: odoVal,
        liters: literVal,
        totalCost: costVal > 0 ? costVal : undefined,
        isFullTank,
      });

      if (odoVal > (vehicle.lastOdometer || 0)) {
        await db.vehicles.update(vehicle.id, {
          lastOdometer: odoVal,
          lastOdometerUpdatedAt: new Date().toISOString(),
        });
      }

      setIsModalOpen(false);
      toast({ title: "Catatan BBM disimpan" });
      onUpdated();
    } catch {
      toast({ variant: "destructive", title: "Gagal menyimpan catatan BBM" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    await db.fuelLogs.delete(id);
    toast({ title: "Catatan BBM dihapus" });
    onUpdated();
  };

  return (
    <section className="relative z-10 bg-white border border-slate-100/90 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Fuel className="w-3.5 h-3.5 stroke-[2.2px]" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-900">Konsumsi BBM</h2>
            <p className="text-[10px] text-slate-400">
              {fuelLogs.length} catatan pengisian
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="h-8 px-3 rounded-xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          <span>Catat BBM</span>
        </button>
      </div>

      {/* Ringkasan Efisiensi & Total Biaya BBM */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-slate-50/80 border border-slate-100 px-3 py-2">
          <p className="text-[10px] font-medium text-slate-400">Rata-rata Konsumsi</p>
          <p className="text-xs font-extrabold text-slate-900 mt-0.5">
            {avgKmPerLiter !== null ? `${avgKmPerLiter.toFixed(1)} km/L` : "Belum cukup data"}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50/80 border border-slate-100 px-3 py-2">
          <p className="text-[10px] font-medium text-slate-400">Total Biaya BBM</p>
          <p className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">
            Rp {totalFuelCost.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Daftar Riwayat Pengisian Terbaru */}
      {sortedDesc.length > 0 && (
        <div className="divide-y divide-slate-100/80">
          {sortedDesc.slice(0, 5).map((item) => (
            <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">
                    {item.liters.toLocaleString("id-ID")} L
                  </span>
                  {item.isFullTank && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Full
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    • {item.odometer.toLocaleString("id-ID")} km
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {item.date}
                  {item.totalCost ? ` • Rp ${item.totalCost.toLocaleString("id-ID")}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                aria-label="Hapus catatan BBM"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Input Catatan BBM */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white">
          <DialogHeader className="space-y-0.5">
            <DialogTitle className="text-base font-bold text-slate-900">
              Catat Pengisian BBM
            </DialogTitle>
            <p className="text-xs text-slate-400">{vehicle.name}</p>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="fuel-date" className="text-xs font-semibold text-slate-700">
                  Tanggal
                </Label>
                <Input
                  id="fuel-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl h-10 text-xs font-semibold"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fuel-odo" className="text-xs font-semibold text-slate-700">
                  Odometer (km)
                </Label>
                <Input
                  id="fuel-odo"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  className="rounded-xl h-10 text-xs font-semibold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="fuel-liters" className="text-xs font-semibold text-slate-700">
                  Jumlah (Liter)
                </Label>
                <Input
                  id="fuel-liters"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0.1"
                  placeholder="Mis. 4.5"
                  value={liters}
                  onChange={(e) => setLiters(e.target.value)}
                  className="rounded-xl h-10 text-xs font-semibold"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fuel-cost" className="text-xs font-semibold text-slate-700">
                  Biaya (Rp)
                </Label>
                <Input
                  id="fuel-cost"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="Mis. 50000"
                  value={totalCost}
                  onChange={(e) => setTotalCost(e.target.value)}
                  className="rounded-xl h-10 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-800">Isi Penuh (Full Tank)</p>
                <p className="text-[10px] text-slate-400">
                  Diperlukan untuk hitung rata-rata km/L
                </p>
              </div>
              <Switch checked={isFullTank} onCheckedChange={setIsFullTank} />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="rounded-2xl h-10 text-xs font-bold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-2xl h-10 text-xs font-bold bg-[#0B2F1B] hover:bg-[#072012] text-white"
              >
                {isSaving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

