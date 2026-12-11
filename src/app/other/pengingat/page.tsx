"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { db, Vehicle, ServiceLog, VehicleDocument } from "@/lib/db";
import { getVehicleServiceStatuses } from "@/lib/reminders";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import {
  Bell,
  Gauge,
  AlertTriangle,
  Calendar,
  ChevronRight,
  History,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function PengingatPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<ServiceLog[]>([]);
  const [docs, setDocs] = useState<VehicleDocument[]>([]);

  useEffect(() => {
    const loadData = async () => {
      const [v, l, d] = await Promise.all([
        db.vehicles.toArray(),
        db.serviceLogs.toArray(),
        db.documents.toArray(),
      ]);
      setVehicles(v);
      setLogs(l);
      setDocs(d);
    };
    loadData();
  }, []);

  const serviceAlerts = vehicles.map((v) => {
    const vehicleLogs = logs.filter((l) => l.vehicleId === v.id);
    const statuses = getVehicleServiceStatuses(vehicleLogs, v.lastOdometer || 0);

    if (statuses.length === 0) {
      return { ...v, sisa: 0, targetOdo: 0, isDue: false, noLog: true, statuses };
    }

    const urgent = statuses[0];
    return {
      ...v,
      sisa: Math.max(0, urgent.remainingKm),
      targetOdo: urgent.targetOdo,
      isDue: urgent.isDue,
      noLog: false,
      statuses,
    };
  });

  const docAlerts = docs
    .map((d) => {
      if (!d.expirationDate) return null;
      const today = new Date();
      const expiry = new Date(d.expirationDate);
      const diffTime = expiry.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const v = vehicles.find((veh) => veh.id === d.vehicleId);
      const isOwnerDoc = d.scope === "owner" || !d.vehicleId;
      return {
        ...d,
        diffDays,
        vehicleName: isOwnerDoc ? d.ownerName || "Pemilik" : v?.name || "Unit",
      };
    })
    .filter(Boolean)
    .sort((a, b) => a!.diffDays - b!.diffDays) as Array<
    VehicleDocument & { diffDays: number; vehicleName: string }
  >;

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-5 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Pengingat</h1>
          <p className="text-[11px] font-medium text-slate-400">
            Status servis unit & masa berlaku dokumen
          </p>
        </div>
      </StickyHeader>

      {/* 1. Status Servis Unit */}
      <section className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-emerald-500" />
            <span>Status Servis Unit</span>
          </h2>
          <span className="text-[11px] font-semibold text-emerald-600">
            {serviceAlerts.filter((s) => !s.isDue && !s.noLog).length} Unit Prima
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {serviceAlerts.map((alert) => (
            <Link
              key={alert.id}
              href={`/vehicles/detail?id=${alert.id}`}
              className={cn(
                "w-full min-w-0 overflow-hidden p-3.5 rounded-2xl border flex items-center justify-between gap-2 shadow-xs transition-colors duration-150",
                alert.noLog
                  ? "bg-slate-50/70 border-slate-100"
                  : alert.isDue
                  ? "bg-rose-50/70 border-rose-200"
                  : "bg-white border-slate-100"
              )}
            >
              <div className="flex flex-1 gap-3 items-center min-w-0">
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    alert.noLog
                      ? "bg-slate-100 text-slate-400"
                      : alert.isDue
                      ? "bg-rose-100 text-rose-600"
                      : "bg-emerald-50 text-emerald-600"
                  )}
                >
                  {alert.isDue ? (
                    <AlertTriangle className="w-4 h-4 stroke-[2.2px]" />
                  ) : (
                    <Gauge className="w-4 h-4 stroke-[2.2px]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-xs text-slate-900 truncate">{alert.name}</h3>
                  <p
                    className={cn(
                      "text-[11px] font-semibold mt-0.5 truncate",
                      alert.noLog
                        ? "text-slate-400"
                        : alert.isDue
                        ? "text-rose-600"
                        : "text-emerald-600"
                    )}
                  >
                    {alert.noLog
                      ? "Belum ada catatan servis"
                      : alert.isDue
                      ? `Waktunya Servis (${alert.statuses[0]?.description})`
                      : `${alert.statuses[0]?.description} • ${alert.sisa?.toLocaleString("id-ID")} km lagi${
                          alert.statuses[0]?.remainingDays !== undefined
                            ? ` / ${alert.statuses[0].remainingDays} hari`
                            : ""
                        }`}
                  </p>
                  {alert.statuses.length > 1 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {alert.statuses.slice(1).map((st) => (
                        <span
                          key={st.description}
                          className={cn(
                            "max-w-full truncate text-[10px] font-semibold px-1.5 py-0.5 rounded-md border",
                            st.isDue
                              ? "bg-rose-50 text-rose-600 border-rose-200"
                              : "bg-slate-50 text-slate-600 border-slate-200/80"
                          )}
                        >
                          {st.description}:{" "}
                          {st.isDue
                            ? "Jatuh tempo"
                            : `${Math.max(0, st.remainingKm).toLocaleString("id-ID")} km`}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
            </Link>
          ))}

          {serviceAlerts.length === 0 && (
            <div className="text-center py-6 bg-white rounded-2xl border border-dashed border-slate-200">
              <History className="w-6 h-6 text-slate-300 mx-auto mb-1" />
              <p className="text-xs text-slate-400 font-medium">Belum ada unit terdaftar</p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Masa Berlaku Dokumen */}
      <section className="relative z-10 space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-emerald-500" />
          <span>Masa Berlaku Dokumen</span>
        </h2>

        {docAlerts.length > 0 ? (
          <div className="flex flex-col gap-2">
            {docAlerts.map((alert) => (
              <Link
                key={alert.id}
                href={`/documents/detail?id=${alert.id}`}
                className={cn(
                  "w-full min-w-0 overflow-hidden p-3.5 rounded-2xl border flex items-center justify-between gap-2 shadow-xs transition-colors duration-150",
                  alert.diffDays < 0
                    ? "bg-rose-50/70 border-rose-200"
                    : alert.diffDays <= 30
                    ? "bg-amber-50/70 border-amber-200"
                    : "bg-white border-slate-100"
                )}
              >
                <div className="flex flex-1 gap-3 items-center min-w-0">
                  <div
                    className={cn(
                      "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                      alert.diffDays < 0
                        ? "bg-rose-100 text-rose-600"
                        : alert.diffDays <= 30
                        ? "bg-amber-100 text-amber-600"
                        : "bg-emerald-50 text-emerald-600"
                    )}
                  >
                    <Calendar className="w-4 h-4 stroke-[2.2px]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-xs text-slate-900 truncate">
                      {alert.type} • {alert.vehicleName}
                    </h3>
                    <p
                      className={cn(
                        "text-[11px] font-semibold mt-0.5 truncate",
                        alert.diffDays < 0
                          ? "text-rose-600"
                          : alert.diffDays <= 30
                          ? "text-amber-700"
                          : "text-emerald-600"
                      )}
                    >
                      {alert.diffDays < 0
                        ? "Masa Berlaku Berakhir"
                        : `Tersisa ${alert.diffDays} hari`}
                      {alert.estimatedCost && alert.estimatedCost > 0
                        ? ` • Est. Rp ${alert.estimatedCost.toLocaleString("id-ID")}`
                        : ""}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 bg-white rounded-2xl border border-dashed border-slate-200">
            <FileText className="w-6 h-6 text-slate-300 mx-auto mb-1" />
            <p className="text-xs text-slate-400 font-medium">
              Belum ada dokumen dengan tanggal berlaku
            </p>
          </div>
        )}
      </section>

      <BottomNav activeTab="other" />
    </div>
  );
}

