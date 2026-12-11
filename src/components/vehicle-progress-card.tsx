"use client";

import { useState } from "react";
import { Vehicle, ServiceLog, db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Gauge, CheckCircle2, AlertTriangle, Clock, Edit3, ArrowUpRight, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { MotorcycleGraphic } from "@/components/motorcycle-graphic";
import { cn } from "@/lib/utils";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface VehicleProgressCardProps {
  vehicle: Vehicle;
  latestLog?: ServiceLog;
  onDataChanged?: () => void;
}

export function VehicleProgressCard({ vehicle, latestLog, onDataChanged }: VehicleProgressCardProps) {
  const [isUpdateOdoOpen, setIsUpdateOdoOpen] = useState(false);
  const [newOdo, setNewOdo] = useState(vehicle.lastOdometer?.toString() || "0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const currentOdo = vehicle.lastOdometer || 0;

  // Hitung status servis
  let progressPercent = 0;
  let remainingKm = 0;
  let targetOdo = 0;
  let statusMode: "no-log" | "safe" | "warning" | "due" = "no-log";

  if (latestLog) {
    const lastServiceOdo = latestLog.odometer;
    const interval = latestLog.nextInterval || 4000;
    targetOdo = lastServiceOdo + interval;
    const distanceRun = Math.max(0, currentOdo - lastServiceOdo);
    progressPercent = Math.min(100, Math.round((distanceRun / interval) * 100));
    remainingKm = Math.max(0, targetOdo - currentOdo);

    if (currentOdo >= targetOdo) {
      statusMode = "due";
    } else if (remainingKm <= 350) {
      statusMode = "warning";
    } else {
      statusMode = "safe";
    }
  }

  const handleUpdateOdometer = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newOdo);
    if (isNaN(val) || val < 0) {
      toast({ variant: "destructive", title: "Angka odometer tidak valid" });
      return;
    }

    try {
      setIsSubmitting(true);
      await db.vehicles.update(vehicle.id!, { lastOdometer: val });
      toast({
        title: "Odometer diperbarui",
        description: `${vehicle.name}: ${val.toLocaleString("id-ID")} km`,
      });
      setIsUpdateOdoOpen(false);
      if (onDataChanged) {
        onDataChanged();
      }
    } catch (err) {
      toast({ variant: "destructive", title: "Gagal memperbarui odometer" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Card className="overflow-hidden border border-slate-100 bg-white shadow-sm hover:shadow-md transition-all rounded-3xl group">
        {/* Motorcycle Visual Hero Banner */}
        <div className="relative h-44 w-full bg-gradient-to-b from-slate-100/80 via-slate-50 to-white flex items-center justify-center border-b border-slate-100/60 overflow-hidden">
          {/* Subtle Grid / Tech background pattern */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(#0f172a 1px, transparent 1px)`,
              backgroundSize: "16px 16px",
            }}
          />

          {/* Motorcycle Graphic / Photo */}
          <MotorcycleGraphic
            type={vehicle.type || "matic"}
            imageUrl={vehicle.imageUrl}
            alt={vehicle.name}
            className="w-full h-full max-w-[280px]"
          />

          {/* Badge Status Floating in Top Corner */}
          <div className="absolute top-4 right-4 z-10">
            {statusMode === "due" ? (
              <span className="flex items-center gap-1.5 bg-rose-50 text-rose-600 border border-rose-200 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
                <AlertTriangle className="w-3.5 h-3.5" /> Servis Sekarang
              </span>
            ) : statusMode === "warning" ? (
              <span className="flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
                <Clock className="w-3.5 h-3.5" /> Segera Servis
              </span>
            ) : statusMode === "safe" ? (
              <span className="flex items-center gap-1.5 bg-emerald-50 text-emerald-600 border border-emerald-200 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" /> Kondisi Prima
              </span>
            ) : (
              <span className="flex items-center gap-1.5 bg-sky-50 text-sky-600 border border-sky-200 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
                <Clock className="w-3.5 h-3.5" /> Unit Aktif
              </span>
            )}
          </div>

          {/* License plate tag */}
          <div className="absolute bottom-3 left-4 z-10 flex items-center gap-2">
            <span className="bg-slate-900/90 text-white font-mono text-[10px] tracking-widest font-semibold px-2.5 py-1 rounded-lg backdrop-blur-sm shadow-sm border border-slate-700/50">
              {vehicle.plate}
            </span>
          </div>
        </div>

        <CardContent className="p-5 space-y-5">
          {/* Vehicle Title & Quick Update Button */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">{vehicle.name}</h3>
              <p className="text-xs text-slate-400 capitalize mt-0.5">
                {vehicle.type ? `Tipe: ${vehicle.type}` : "Sepeda Motor"}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setNewOdo(currentOdo.toString());
                setIsUpdateOdoOpen(true);
              }}
              className="h-8 rounded-full border-slate-200 hover:border-primary text-xs font-semibold gap-1.5 text-slate-700 hover:text-primary transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              Update KM
            </Button>
          </div>

          {/* Mileage Metrics Box */}
          <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium">
                <Gauge className="w-3.5 h-3.5 text-slate-400" />
                <span>Odometer Saat Ini</span>
              </div>
              <p className="text-base font-bold text-slate-900">
                {currentOdo.toLocaleString("id-ID")}{" "}
                <span className="text-xs font-normal text-slate-500">km</span>
              </p>
            </div>

            <div className="space-y-0.5 border-l border-slate-200/70 pl-3">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium">
                <Wrench className="w-3.5 h-3.5 text-slate-400" />
                <span>Target Servis</span>
              </div>
              <p className="text-base font-bold text-slate-900">
                {targetOdo > 0 ? (
                  <>
                    {targetOdo.toLocaleString("id-ID")}{" "}
                    <span className="text-xs font-normal text-slate-500">km</span>
                  </>
                ) : (
                  <span className="text-xs text-slate-400 font-normal">Belum ada</span>
                )}
              </p>
            </div>
          </div>

          {/* Service Progress Bar */}
          {latestLog ? (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-600">Interval Pemakaian Servis</span>
                <span
                  className={cn(
                    "font-bold",
                    statusMode === "due"
                      ? "text-rose-600"
                      : statusMode === "warning"
                      ? "text-amber-600"
                      : "text-primary"
                  )}
                >
                  {statusMode === "due"
                    ? "Terlewat!"
                    : `${remainingKm.toLocaleString("id-ID")} km lagi`}
                </span>
              </div>

              {/* Custom dynamic colored progress track */}
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden p-[2px]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    statusMode === "due"
                      ? "bg-rose-500"
                      : statusMode === "warning"
                      ? "bg-amber-500"
                      : "bg-gradient-to-r from-sky-400 to-blue-600"
                  )}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-400 pt-0.5">
                <span>Servis lalu: {latestLog.odometer.toLocaleString("id-ID")} km</span>
                <span>{progressPercent}% interval terpakai</span>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-blue-900">Belum ada riwayat servis</p>
                <p className="text-[11px] text-blue-600">Catat servis pertama untuk memantau interval.</p>
              </div>
              <Link href="/logs">
                <Button size="sm" variant="ghost" className="h-8 px-2 text-primary font-semibold text-xs gap-1">
                  Catat <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Quick Update Odometer */}
      <Dialog open={isUpdateOdoOpen} onOpenChange={setIsUpdateOdoOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg font-bold text-slate-900">Update Odometer</DialogTitle>
            <p className="text-xs text-slate-500">
              Masukkan angka kilometer speedometer terkini untuk {vehicle.name}.
            </p>
          </DialogHeader>

          <form onSubmit={handleUpdateOdometer} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="quick-odo" className="text-xs font-semibold text-slate-700">
                Odometer Saat Ini (km)
              </Label>
              <div className="relative">
                <Input
                  id="quick-odo"
                  type="number"
                  min="0"
                  value={newOdo}
                  onChange={(e) => setNewOdo(e.target.value)}
                  placeholder="Contoh: 15420"
                  className="rounded-xl h-11 pr-12 text-base font-bold text-slate-900"
                  required
                  autoFocus
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                  km
                </span>
              </div>
              {parseInt(newOdo) < currentOdo && (
                <p className="text-[11px] text-amber-600 font-medium">
                  Perhatian: Angka lebih kecil dari odometer tercatat sebelumnya ({currentOdo.toLocaleString("id-ID")} km).
                </p>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUpdateOdoOpen(false)}
                className="flex-1 rounded-xl h-11 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 rounded-xl h-11 text-xs font-bold shadow-md shadow-primary/20"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan KM"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
