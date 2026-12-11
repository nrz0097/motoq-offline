"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import { db, Vehicle, ServiceLog, VehicleDocument, FuelLog } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { SmartScooterGraphic } from "@/components/smart-scooter-graphic";
import { VehicleFormFullscreen } from "@/components/vehicle-form-fullscreen";
import { HomeAnalyticsCompact } from "@/components/home-analytics-compact";
import {
  Bell,
  Gauge,
  History,
  FileText,
  ShieldCheck,
  Plus,
  Bike,
  Fuel,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Check,
  Edit3,
  Wrench,
  AlertTriangle,
  Camera,
  X,
  Calendar,
  ChevronRight,
  User,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  getReminderSettings,
  checkOdometerServiceAlert,
  syncScheduledNotifications,
  getVehicleServiceStatuses,
  getMostUrgentServiceStatus,
} from "@/lib/reminders";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

export default function Dashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<ServiceLog[]>([]);
  const [docs, setDocs] = useState<VehicleDocument[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);

  // Carousel Swiper State
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Modal State for Quick Odometer Update
  const [isOdoModalOpen, setIsOdoModalOpen] = useState(false);
  const [odoInput, setOdoInput] = useState("");
  const [isSubmittingOdo, setIsSubmittingOdo] = useState(false);

  // Add Vehicle Modal State
  const [isAddVehicleModalOpen, setIsAddVehicleModalOpen] = useState(false);

  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    try {
      const [allVehicles, allLogs, allDocs, allFuelLogs] = await Promise.all([
        db.vehicles.toArray(),
        db.serviceLogs.toArray(),
        db.documents.toArray(),
        db.fuelLogs.toArray(),
      ]);
      setVehicles(allVehicles);
      setLogs(allLogs);
      setDocs(allDocs);
      setFuelLogs(allFuelLogs);
      if (allVehicles.length > 0 && selectedVehicleId === null) {
        const firstId = allVehicles[0].id || null;
        setSelectedVehicleId(firstId);
        if (firstId && typeof window !== "undefined") {
          localStorage.setItem("motoq_active_vehicle_id", String(firstId));
        }
      }
    } catch (err) {
      console.error("Gagal memuat data", err);
    } finally {
      setLoading(false);
    }
  }, [selectedVehicleId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Synchronize Carousel Slide with Active Vehicle
  useEffect(() => {
    if (!carouselApi) return;
    const onSelect = () => {
      const idx = carouselApi.selectedScrollSnap();
      setActiveSlideIndex(idx);
      if (vehicles[idx]) {
        const vehId = vehicles[idx].id || null;
        setSelectedVehicleId(vehId);
        if (vehId && typeof window !== "undefined") {
          localStorage.setItem("motoq_active_vehicle_id", String(vehId));
        }
      }
    };
    carouselApi.on("select", onSelect);
    return () => {
      carouselApi.off("select", onSelect);
    };
  }, [carouselApi, vehicles]);

  // Current selected vehicle
  const activeVehicle = useMemo(() => {
    if (!vehicles.length) return null;
    return vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];
  }, [vehicles, selectedVehicleId]);

  // Dynamic Greeting based on time of day
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) return "Selamat Pagi, Rider";
    if (hour >= 11 && hour < 15) return "Selamat Siang, Rider";
    if (hour >= 15 && hour < 18) return "Selamat Sore, Rider";
    return "Selamat Malam, Rider";
  }, []);

  // Service log stats for active vehicle
  const activeVehicleLogs = useMemo(() => {
    if (!activeVehicle?.id) return [];
    return logs
      .filter((l) => l.vehicleId === activeVehicle.id)
      .sort((a, b) => b.odometer - a.odometer);
  }, [logs, activeVehicle]);

  const activeVehicleFuelLogs = useMemo(() => {
    if (!activeVehicle?.id) return [];
    return fuelLogs.filter((f) => f.vehicleId === activeVehicle.id);
  }, [fuelLogs, activeVehicle]);

  const latestLog = activeVehicleLogs[0];

  // Calculate Health percentage and remaining distance (berdasarkan interval paling mendesak)
  const currentOdo = activeVehicle?.lastOdometer || 0;
  const urgentService = getMostUrgentServiceStatus(activeVehicleLogs, currentOdo);
  let serviceStatusText = "100% Prima";
  let remainingKm = 4000;
  let isDue = false;
  let healthPercent = 100;

  if (urgentService) {
    remainingKm = Math.max(0, urgentService.remainingKm);
    healthPercent = urgentService.healthPercent;
    if (urgentService.isDue) {
      isDue = true;
      serviceStatusText = "Waktunya Servis!";
    } else {
      serviceStatusText = `${healthPercent}% Prima`;
    }
  }

  const serviceGrade = !latestLog
    ? { letter: "-", badgeClass: "bg-slate-100 text-slate-400" }
    : healthPercent >= 70
    ? { letter: "A", badgeClass: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/25" }
    : healthPercent >= 50
    ? { letter: "B", badgeClass: "bg-teal-500 text-white shadow-sm shadow-teal-500/25" }
    : healthPercent >= 30
    ? { letter: "C", badgeClass: "bg-amber-400 text-slate-900 shadow-sm shadow-amber-400/25" }
    : healthPercent >= 10
    ? { letter: "D", badgeClass: "bg-orange-500 text-white shadow-sm shadow-orange-500/25" }
    : { letter: "E", badgeClass: "bg-rose-500 text-white shadow-sm shadow-rose-500/25" };

  // Count active notifications
  const dueServiceCount = vehicles.filter((v) => {
    const vLogs = logs.filter((l) => l.vehicleId === v.id);
    return Boolean(getMostUrgentServiceStatus(vLogs, v.lastOdometer || 0)?.isDue);
  }).length;

  const expiringDocCount = docs.filter((d) => {
    if (!d.expirationDate) return false;
    const diffDays = Math.ceil(
      (new Date(d.expirationDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays <= 30;
  }).length;

  const totalAlerts = dueServiceCount + expiringDocCount;

  // Jadwal Terdekat: Hanya muncul jika reminder sudah diset & mendekati tanggal (H-X)
  const allUpcomingSchedules = useMemo(() => {
    const schedules: {
      id: string;
      type: "SERVICE" | "DOCUMENT";
      title: string;
      vehicleName: string;
      dateText: string;
      urgencyScore: number;
      statusLabel: string;
      statusVariant: "danger" | "warning" | "info";
      href: string;
    }[] = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Ambang batas pengingat (bisa disesuaikan user, default H-30)
    const thresholdDays = 30;

    // 1. Pengingat Dokumen & Pajak (Hanya jika ada tanggal & mendekati tanggal batas)
    docs.forEach((d) => {
      if (!d.expirationDate) return;
      const exp = new Date(d.expirationDate);
      exp.setHours(0, 0, 0, 0);
      const diffMs = exp.getTime() - today.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      // HANYA muncul jika sudah mendekati tanggal (diffDays <= thresholdDays)
      if (diffDays > thresholdDays) return;

      const v = vehicles.find((veh) => veh.id === d.vehicleId);
      const isOwnerDoc = d.scope === "owner" || !d.vehicleId;
      const vehicleLabel = isOwnerDoc ? d.ownerName || "Pemilik" : v ? v.name : "Unit Umum";

      let statusLabel = "";
      let statusVariant: "danger" | "warning" | "info" = "info";
      let urgencyScore = diffDays;

      if (diffDays < 0) {
        statusLabel = "Telat";
        statusVariant = "danger";
        urgencyScore = -1000 + diffDays;
      } else if (diffDays === 0) {
        statusLabel = "Hari Ini";
        statusVariant = "danger";
        urgencyScore = -10;
      } else if (diffDays === 1) {
        statusLabel = "H-1";
        statusVariant = "warning";
        urgencyScore = 1;
      } else if (diffDays <= 3) {
        statusLabel = "Segera";
        statusVariant = "warning";
        urgencyScore = 2;
      } else if (diffDays <= 7) {
        statusLabel = "H-7";
        statusVariant = "warning";
        urgencyScore = 7;
      } else if (diffDays <= 14) {
        statusLabel = `H-${diffDays}`;
        statusVariant = "warning";
        urgencyScore = diffDays;
      } else {
        statusLabel = `H-${diffDays}`;
        statusVariant = "info";
        urgencyScore = diffDays;
      }

      const formattedDate = exp.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      schedules.push({
        id: `doc-${d.id}`,
        type: "DOCUMENT",
        title: d.type || "Dokumen / Pajak",
        vehicleName: vehicleLabel,
        dateText: formattedDate,
        urgencyScore,
        statusLabel,
        statusVariant,
        href: d.vehicleId ? `/documents?vehicleId=${d.vehicleId}` : "/documents",
      });
    });

    // 2. Pengingat Servis Berkala (Cek semua jenis/interval servis per unit)
    const reminderLeadKm = getReminderSettings().serviceLeadKm;
    vehicles.forEach((v) => {
      const vLogs = logs.filter((l) => l.vehicleId === v.id);
      const statuses = getVehicleServiceStatuses(vLogs, v.lastOdometer || 0);

      statuses.forEach((status, idx) => {
        // HANYA muncul jika sudah mendekati ambang reminder yang diatur atau telat
        if (status.remainingKm > reminderLeadKm) return;

        let statusLabel = "";
        let statusVariant: "danger" | "warning" | "info" = "warning";
        let urgencyScore = status.remainingKm;

        if (status.remainingKm <= 0) {
          statusLabel = "Telat";
          statusVariant = "danger";
          urgencyScore = -500 + status.remainingKm;
        } else if (status.remainingKm <= 100) {
          statusLabel = "Hari Ini";
          statusVariant = "danger";
          urgencyScore = 0;
        } else if (status.remainingKm <= 200) {
          statusLabel = "H-1";
          statusVariant = "warning";
          urgencyScore = 1;
        } else if (status.remainingKm <= 350) {
          statusLabel = "Segera";
          statusVariant = "warning";
          urgencyScore = 2;
        } else {
          statusLabel = "H-7";
          statusVariant = "warning";
          urgencyScore = 7;
        }

        schedules.push({
          id: `service-${v.id}-${idx}`,
          type: "SERVICE",
          title: status.description || "Servis Berkala Rutin",
          vehicleName: v.name,
          dateText: `${status.targetOdo.toLocaleString("id-ID")} km`,
          urgencyScore,
          statusLabel,
          statusVariant,
          href: `/logs?vehicleId=${v.id}`,
        });
      });
    });

    // Urutkan jadwal yang paling mendesak di posisi teratas
    return schedules.sort((a, b) => a.urgencyScore - b.urgencyScore);
  }, [vehicles, logs, docs]);

  // Handle Quick Odometer Submit
  const handleSaveOdometer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle?.id) return;
    const num = parseInt(odoInput);
    if (isNaN(num) || num < 0) {
      toast({ variant: "destructive", title: "Odometer tidak valid" });
      return;
    }

    try {
      setIsSubmittingOdo(true);
      await db.vehicles.update(activeVehicle.id, {
        lastOdometer: num,
        lastOdometerUpdatedAt: new Date().toISOString(),
      });

      const alertRes = await checkOdometerServiceAlert(
        activeVehicle.id,
        num,
        activeVehicle.name
      );
      await syncScheduledNotifications();

      if (alertRes.level === "due" || alertRes.level === "warning") {
        toast({
          title: alertRes.level === "due" ? "Waktunya Servis!" : "Servis Segera Tiba",
          description: alertRes.message,
        });
      } else {
        toast({
          title: "Odometer Berhasil Diperbarui",
          description: `${activeVehicle.name}: ${num.toLocaleString("id-ID")} km`,
        });
      }
      setIsOdoModalOpen(false);
      fetchData();
    } catch (err) {
      toast({ variant: "destructive", title: "Gagal memperbarui odometer" });
    } finally {
      setIsSubmittingOdo(false);
    }
  };

  const isAddSlideActive = vehicles.length > 0 && activeSlideIndex === vehicles.length;

  if (isAddVehicleModalOpen) {
    return (
      <VehicleFormFullscreen
        isOpen={isAddVehicleModalOpen}
        onClose={() => setIsAddVehicleModalOpen(false)}
        onSuccess={async (newVehicle) => {
          setIsAddVehicleModalOpen(false);
          const all = await db.vehicles.toArray();
          setVehicles(all);
          if (newVehicle.id) {
            setSelectedVehicleId(newVehicle.id);
            const newIdx = all.findIndex((v) => v.id === newVehicle.id);
            if (newIdx !== -1 && carouselApi) {
              setTimeout(() => carouselApi.scrollTo(newIdx), 150);
            }
          }
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-24 page-transition overflow-x-clip">
      {/* Dynamic Background Organic Green Wave (Matches Reference Design) */}
      <div className="absolute -top-6 -right-12 w-[340px] h-[520px] pointer-events-none z-0">
        <svg
          viewBox="0 0 340 520"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-cover"
        >
          {/* Main Organic Soft Wave Swoosh */}
          <path
            d="M340 60 C260 100, 110 190, 70 300 C30 400, 80 470, 180 520 L340 520 Z"
            fill="url(#wave-swoosh-grad)"
          />
          {/* Secondary Layered Wave with Subtle Depth */}
          <path
            d="M340 130 C275 165, 145 240, 115 330 C85 410, 125 475, 230 520 L340 520 Z"
            fill="url(#wave-accent-grad)"
          />
          <defs>
            <linearGradient id="wave-swoosh-grad" x1="320" y1="60" x2="60" y2="420" gradientUnits="userSpaceOnUse">
              <stop stopColor="#bbf7d0" stopOpacity="0.65" />
              <stop offset="0.45" stopColor="#d9f99d" stopOpacity="0.5" />
              <stop offset="0.85" stopColor="#a7f3d0" stopOpacity="0.25" />
              <stop offset="1" stopColor="#f0fdf4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="wave-accent-grad" x1="340" y1="130" x2="115" y2="420" gradientUnits="userSpaceOnUse">
              <stop stopColor="#86efac" stopOpacity="0.35" />
              <stop offset="0.6" stopColor="#bef264" stopOpacity="0.25" />
              <stop offset="1" stopColor="#dcfce7" stopOpacity="0.05" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* 1. TOP BAR (App Title & Notifications) */}
      <StickyHeader className="flex justify-between items-center">
        {/* App Title MotoQ on the left */}
        <div className="flex items-center gap-1">
          <span className="text-lg font-black tracking-tight text-slate-900">
            Moto<span className="text-emerald-500">Q</span>
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mb-2" />
        </div>

        {/* Reminder shortcut on the right */}
        <Link
          href="/other/pengingat"
          aria-label="Pengingat Servis & Dokumen"
          className="relative w-8 h-8 rounded-full border border-slate-200/80 bg-white flex items-center justify-center text-slate-700 shadow-xs hover:border-emerald-300 active:scale-95 transition-[transform,border-color] duration-150"
        >
          <Bell className="w-4 h-4 stroke-[2.2px]" />
          {totalAlerts > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
        </Link>
      </StickyHeader>

      {/* 2. GREETING & HEADLINE (Matches "Ride Smart, Go Green.") */}
      <section className="relative z-10 space-y-1 mt-3">
        <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-emerald-500" />
          <span>{greeting}</span>
        </p>

        <h1 className="text-[22px] leading-[1.18] font-extrabold tracking-tight text-slate-900">
          Rawat Cerdas, <br />
          <span className="text-emerald-500">Performa Prima.</span>
        </h1>

        <div className="pt-0.5 flex items-center justify-between">
          {isAddSlideActive ? (
            <button
              onClick={() => setIsAddVehicleModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-[11px] text-emerald-600 font-bold hover:text-emerald-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5px]" />
              <span>Tambah Unit Baru</span>
            </button>
          ) : activeVehicle ? (
            <Link
              href={`/vehicles/detail?id=${activeVehicle.id}`}
              className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 font-semibold hover:text-emerald-700 transition-colors group"
            >
              <span>{activeVehicle.name}</span>
              <span>•</span>
              <span className="font-mono text-slate-500">{activeVehicle.plate}</span>
              <ChevronRight className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ) : (
            <p className="text-[11px] text-slate-400 font-medium">Garasi Digital MotoQ</p>
          )}

          {/* Smooth Animated Pagination Dots in Vehicle Bar */}
          {vehicles.length > 0 && (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: vehicles.length + 1 }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => carouselApi?.scrollTo(idx)}
                  className={cn(
                    "transition-all duration-300 rounded-full",
                    activeSlideIndex === idx
                      ? "w-4 h-1.5 bg-emerald-500 shadow-sm"
                      : "w-1.5 h-1.5 bg-slate-200/90 hover:bg-slate-300"
                  )}
                  aria-label={`Pilih slide ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. HERO MOTORCYCLE SHOWCASE (Full-Bleed Edge-to-Edge Swipeable Carousel) */}
      <section className="relative z-20 -mx-5 w-[calc(100%+2.5rem)] pt-0 pb-0 flex flex-col items-center justify-center mt-1">
        {loading ? (
          <div className="w-[calc(100%-2.5rem)] h-48 rounded-2xl bg-slate-100 animate-pulse mx-auto" />
        ) : vehicles.length > 0 ? (
          <div className="w-full flex flex-col items-center">
            <Carousel
              setApi={setCarouselApi}
              opts={{
                loop: false,
                align: "center",
              }}
              className="w-full cursor-grab active:cursor-grabbing select-none"
            >
              <CarouselContent className="-ml-0">
                {vehicles.map((v) => (
                  <CarouselItem key={v.id} className="pl-0 flex justify-center items-center">
                    <SmartScooterGraphic
                      imageUrl={v.imageUrl}
                      alt={v.name}
                      className="w-full"
                    />
                  </CarouselItem>
                ))}

                {/* Extra Slide: Add New Vehicle (+) */}
                <CarouselItem className="pl-0 flex justify-center items-center py-2">
                  <div
                    onClick={() => setIsAddVehicleModalOpen(true)}
                    className="relative z-20 w-full h-[190px] max-w-[290px] rounded-3xl bg-white/70 backdrop-blur-sm border-2 border-dashed border-emerald-300 hover:border-emerald-500 hover:bg-emerald-50/70 cursor-pointer flex flex-col items-center justify-center p-5 text-center transition-all group shadow-sm mb-2"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mb-2 group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-sm">
                      <Plus className="w-5 h-5 stroke-[2.5px]" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors">
                      Tambah Unit
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Daftarkan armada baru
                    </p>
                  </div>
                </CarouselItem>
              </CarouselContent>
            </Carousel>
          </div>
        ) : (
          <div className="w-[calc(100%-2.5rem)] py-8 px-5 bg-white rounded-2xl border border-dashed border-emerald-200 text-center flex flex-col items-center mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-2">
              <Bike className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">Belum Ada Unit</h3>
            <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
              Daftarkan unit pertama Anda.
            </p>
            <Link href="/vehicles">
              <Button className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 h-9 shadow-sm shadow-emerald-600/20">
                <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Unit
              </Button>
            </Link>
          </div>
        )}
      </section>

      {/* 4. TRIPLE FLOATING METRIC PILL CARD (Grade ABCDE, Status Servis & Odometer) */}
      {vehicles.length > 0 && (
        <section
          className="relative z-10 mt-2 bg-white rounded-2xl px-2.5 py-3 border border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] grid grid-cols-[auto_1fr_1fr] items-center divide-x divide-slate-100"
        >
          {/* Far Left Metric: Service Grade Indicator (A/B/C/D/E) */}
          <div className="pr-2.5 pl-0.5 flex items-center justify-center shrink-0">
            <div
              className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black tracking-tight",
                isAddSlideActive ? "bg-slate-100 text-slate-400" : serviceGrade.badgeClass
              )}
            >
              {isAddSlideActive ? "-" : serviceGrade.letter}
            </div>
          </div>

          {/* Middle Metric: Service Health Status or Garage Info */}
          <div className="px-2.5 flex items-center gap-2 min-w-0">
            <div
              className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                isAddSlideActive
                  ? "bg-emerald-50 text-emerald-600"
                  : isDue
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-emerald-600"
              )}
            >
              {isAddSlideActive ? (
                <Plus className="w-4 h-4 stroke-[2.5px]" />
              ) : isDue ? (
                <AlertTriangle className="w-4 h-4 stroke-[2.2px]" />
              ) : (
                <ShieldCheck className="w-4 h-4 stroke-[2.2px]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 leading-tight truncate">
                {isAddSlideActive ? "Garasi" : "Status Servis"}
              </p>
              <p
                className={cn(
                  "text-[13px] font-extrabold tracking-tight mt-0.5 whitespace-nowrap truncate",
                  isAddSlideActive
                    ? "text-emerald-600"
                    : isDue
                    ? "text-rose-600 animate-pulse"
                    : "text-slate-900"
                )}
              >
                {isAddSlideActive ? "Unit Baru" : latestLog ? serviceStatusText : "Belum Ada"}
              </p>
            </div>
          </div>

          {/* Right Metric: Current Odometer or Fleet Count */}
          <div className="pl-2.5 pr-0.5 flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              {isAddSlideActive ? (
                <Bike className="w-4 h-4 stroke-[2.2px]" />
              ) : (
                <Gauge className="w-4 h-4 stroke-[2.2px]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 leading-tight truncate">
                {isAddSlideActive ? "Total Armada" : "Odometer"}
              </p>
              <p className="text-[13px] font-extrabold text-slate-900 tracking-tight mt-0.5 whitespace-nowrap truncate">
                {isAddSlideActive ? (
                  `${vehicles.length} Unit`
                ) : (
                  <>
                    {currentOdo.toLocaleString("id-ID")}{" "}
                    <span className="text-[10px] font-semibold text-slate-400">km</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 5. PRIMARY ACTION CTA BUTTON */}
      {vehicles.length > 0 && (
        <section className="relative z-10 mt-3">
          {isAddSlideActive ? (
            <button
              onClick={() => setIsAddVehicleModalOpen(true)}
              className="w-full bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl h-11 font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-950/15 active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold tracking-wide">Tambah Unit Baru</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setOdoInput(currentOdo.toString());
                setIsOdoModalOpen(true);
              }}
              className="w-full bg-[#0B2F1B] hover:bg-[#072012] text-white rounded-2xl h-11 font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-950/15 active:scale-[0.98] transition-all"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold tracking-wide">Update Odometer</span>
            </button>
          )}
        </section>
      )}

      {/* 6. BOTTOM 4-ACTION SQUIRCLE TILES (Find Bike, My Rides, Battery, Support Style) */}
      <section className="relative z-10 mt-3">
        <div className="grid grid-cols-4 gap-2">
          {/* Tile 1: Catatan BBM */}
          <Link href="/other/bbm" className="group">
            <div className="bg-white rounded-2xl p-2.5 border border-slate-100 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-emerald-200 transition-all">
              <div className="w-8 h-8 rounded-xl bg-emerald-50/80 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                <Fuel className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <span className="text-[10px] font-semibold text-slate-700 tracking-tight text-center">
                BBM
              </span>
            </div>
          </Link>

          {/* Tile 2: Riwayat Perawatan */}
          <Link href="/logs" className="group">
            <div className="bg-white rounded-2xl p-2.5 border border-slate-100 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-emerald-200 transition-all">
              <div className="w-8 h-8 rounded-xl bg-emerald-50/80 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                <History className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <span className="text-[10px] font-semibold text-slate-700 tracking-tight text-center">
                Servis
              </span>
            </div>
          </Link>

          {/* Tile 3: Brankas Dokumen */}
          <Link href="/documents?from=home" className="group">
            <div className="bg-white rounded-2xl p-2.5 border border-slate-100 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-emerald-200 transition-all">
              <div className="w-8 h-8 rounded-xl bg-emerald-50/80 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                <FileText className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <span className="text-[10px] font-semibold text-slate-700 tracking-tight text-center">
                Dokumen
              </span>
            </div>
          </Link>

          {/* Tile 4: Pusat Pengingat */}
          <Link href="/other/pengingat" className="group">
            <div className="bg-white rounded-2xl p-2.5 border border-slate-100 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-emerald-200 transition-all relative">
              <div className="w-8 h-8 rounded-xl bg-emerald-50/80 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                <Bell className="w-4 h-4 stroke-[2.2px]" />
              </div>
              <span className="text-[10px] font-semibold text-slate-700 tracking-tight text-center">
                Pengingat
              </span>
              {totalAlerts > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-rose-500 rounded-full" />
              )}
            </div>
          </Link>
        </div>
      </section>

      {/* 6B. COMPACT 2-COLUMN ANALYTICS CHARTS */}
      {vehicles.length > 0 && (
        <HomeAnalyticsCompact
          serviceLogs={isAddSlideActive ? [] : activeVehicleLogs}
          fuelLogs={isAddSlideActive ? [] : activeVehicleFuelLogs}
        />
      )}

      {/* 7. JADWAL TERDEKAT (Hanya muncul jika ada reminder yang mendekati tanggal) */}
      {allUpcomingSchedules.length > 0 && (
        <section className="relative z-10 mt-5 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 stroke-[2.2px]" />
              <h2 className="text-xs font-bold text-slate-800">
                Jadwal Terdekat
              </h2>
            </div>
            <Link
              href="/other/pengingat"
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 group transition-colors"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="space-y-2">
            {allUpcomingSchedules.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="bg-white border border-slate-100/90 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-emerald-200/60 active:scale-[0.99] transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      item.type === "SERVICE"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-blue-50 text-blue-700"
                    )}
                  >
                    {item.type === "SERVICE" ? (
                      <Wrench className="w-4 h-4 stroke-[2.2px]" />
                    ) : (
                      <FileText className="w-4 h-4 stroke-[2.2px]" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    {/* Nama Reminder */}
                    <h3 className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-900 transition-colors">
                      {item.title}
                    </h3>
                    {/* Nama Unit Saja */}
                    <p className="text-[11px] font-medium text-slate-400 truncate">
                      {item.vehicleName}
                    </p>
                  </div>
                </div>

                {/* Status Jadwal & Teks Tanggal / Odometer Rata Kanan Presisi */}
                <div className="shrink-0 flex flex-col items-end justify-center gap-1 text-right">
                  <span
                    className={cn(
                      "text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap border",
                      item.statusVariant === "danger" &&
                        "bg-rose-50 text-rose-700 border-rose-200/80 animate-pulse",
                      item.statusVariant === "warning" &&
                        "bg-amber-50 text-amber-800 border-amber-200/80",
                      item.statusVariant === "info" &&
                        "bg-blue-50 text-blue-700 border-blue-200/70"
                    )}
                  >
                    {item.statusLabel}
                  </span>
                  {/* Teks Tanggal / Odometer di Bawah Status Rata Kanan */}
                  <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                    {item.dateText}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* QUICK ODOMETER UPDATE MODAL */}
      <Dialog open={isOdoModalOpen} onOpenChange={setIsOdoModalOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white">
          <DialogHeader className="space-y-0.5">
            <DialogTitle className="text-lg font-bold text-slate-900">Update Odometer</DialogTitle>
            <p className="text-xs text-slate-400">
              {activeVehicle?.name}
            </p>
          </DialogHeader>

          <form onSubmit={handleSaveOdometer} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="speedo-odo" className="text-xs font-semibold text-slate-700">
                Odometer (km)
              </Label>
              <div className="relative">
                <Input
                  id="speedo-odo"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="0"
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

      {/* 7. BOTTOM NAVIGATION */}
      <BottomNav />
    </div>
  );
}
