"use client";

import { useState, useEffect, useMemo } from "react";
import { db, Vehicle, ServiceLog, FuelLog } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ServiceExpenseSummary } from "@/components/service-expense-summary";
import { BarChart3, Fuel, Wallet } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  Cell,
} from "recharts";
import { cn } from "@/lib/utils";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export default function AnalisaPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<ServiceLog[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | "all">("all");
  const [fuelChartTab, setFuelChartTab] = useState<"efficiency" | "cost">("efficiency");

  useEffect(() => {
    const loadData = async () => {
      const [v, l, f] = await Promise.all([
        db.vehicles.toArray(),
        db.serviceLogs.toArray(),
        db.fuelLogs.toArray(),
      ]);
      setVehicles(v);
      setLogs(l);
      setFuelLogs(f);
    };
    loadData();
  }, []);

  const filteredServiceLogs = useMemo(() => {
    if (selectedVehicleId === "all") return logs;
    return logs.filter((l) => l.vehicleId === selectedVehicleId);
  }, [logs, selectedVehicleId]);

  const filteredFuelLogs = useMemo(() => {
    if (selectedVehicleId === "all") return fuelLogs;
    return fuelLogs.filter((f) => f.vehicleId === selectedVehicleId);
  }, [fuelLogs, selectedVehicleId]);

  const { avgKmPerLiter, totalFuelCost, efficiencySeries, monthlyFuelCostSeries } = useMemo(() => {
    const costSum = filteredFuelLogs.reduce((sum, l) => sum + (l.totalCost || 0), 0);

    // Hitung efisiensi per unit secara terpisah agar odometer antar unit tidak tercampur
    const groupedByVehicle = new Map<number, FuelLog[]>();
    for (const fl of filteredFuelLogs) {
      const arr = groupedByVehicle.get(fl.vehicleId) || [];
      arr.push(fl);
      groupedByVehicle.set(fl.vehicleId, arr);
    }

    let distSum = 0;
    let literSum = 0;
    const effPoints: Array<{ date: string; label: string; kmPerLiter: number }> = [];

    for (const vFuels of groupedByVehicle.values()) {
      const sortedAsc = [...vFuels].sort((a, b) => a.odometer - b.odometer);
      let lastFullOdo: number | null = null;
      let accumLiters = 0;

      for (const log of sortedAsc) {
        if (lastFullOdo !== null) {
          accumLiters += log.liters || 0;
          if (log.isFullTank && log.odometer > lastFullOdo && accumLiters > 0) {
            const dist = log.odometer - lastFullOdo;
            const kml = Number((dist / accumLiters).toFixed(1));
            effPoints.push({
              date: log.date,
              label: log.date.slice(5),
              kmPerLiter: kml,
            });
            distSum += dist;
            literSum += accumLiters;
            lastFullOdo = log.odometer;
            accumLiters = 0;
          }
        } else if (log.isFullTank) {
          lastFullOdo = log.odometer;
          accumLiters = 0;
        }
      }
    }

    effPoints.sort((a, b) => a.date.localeCompare(b.date));

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const buckets: Array<{ key: string; label: string; total: number; isCurrent: boolean }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(curYear, curMonth - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: MONTH_SHORT[d.getMonth()],
        total: 0,
        isCurrent: i === 0,
      });
    }

    for (const log of filteredFuelLogs) {
      const c = log.totalCost || 0;
      if (c <= 0) continue;
      const d = new Date(log.date);
      if (isNaN(d.getTime())) continue;
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.total += c;
    }

    return {
      avgKmPerLiter: literSum > 0 ? distSum / literSum : null,
      totalFuelCost: costSum,
      efficiencySeries: effPoints.slice(-8),
      monthlyFuelCostSeries: buckets,
    };
  }, [filteredFuelLogs]);

  const hasServiceCost = filteredServiceLogs.some((l) => (l.cost || 0) > 0);
  const hasFuelData = efficiencySeries.length > 0 || totalFuelCost > 0;

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Analisa</h1>
          <p className="text-[11px] font-medium text-slate-400">
            Grafik pengeluaran servis & konsumsi BBM
          </p>
        </div>
      </StickyHeader>

      {/* Filter Unit */}
      {vehicles.length > 0 && (
        <section className="relative z-10 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedVehicleId("all")}
            className={cn(
              "px-3 h-8 rounded-2xl text-[11px] font-bold border whitespace-nowrap transition-colors shrink-0",
              selectedVehicleId === "all"
                ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            )}
          >
            Semua Unit
          </button>
          {vehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => v.id && setSelectedVehicleId(v.id)}
              className={cn(
                "px-3 h-8 rounded-2xl text-[11px] font-bold border whitespace-nowrap transition-colors shrink-0",
                selectedVehicleId === v.id
                  ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              )}
            >
              {v.name}
            </button>
          ))}
        </section>
      )}

      {/* 1. Grafik Pengeluaran Servis */}
      {hasServiceCost ? (
        <ServiceExpenseSummary logs={filteredServiceLogs} title="Pengeluaran Servis" />
      ) : (
        <section className="relative z-10 bg-white border border-dashed border-slate-200 rounded-3xl p-6 text-center space-y-1.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Wallet className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800">Belum Ada Data Biaya Servis</p>
          <p className="text-[11px] text-slate-400">
            Isi nominal biaya saat mencatat servis untuk melihat grafik pengeluaran.
          </p>
        </section>
      )}

      {/* 2. Grafik Konsumsi & Biaya BBM */}
      {hasFuelData ? (
        <section className="relative z-10 bg-white border border-slate-100/90 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Fuel className="w-3.5 h-3.5 stroke-[2.2px]" />
              </div>
              <h2 className="text-xs font-bold text-slate-900">Konsumsi & Biaya BBM</h2>
            </div>

            {efficiencySeries.length > 0 && totalFuelCost > 0 && (
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setFuelChartTab("efficiency")}
                  className={cn(
                    "px-2 py-0.5 rounded-lg transition-colors",
                    fuelChartTab === "efficiency"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500"
                  )}
                >
                  km/L
                </button>
                <button
                  type="button"
                  onClick={() => setFuelChartTab("cost")}
                  className={cn(
                    "px-2 py-0.5 rounded-lg transition-colors",
                    fuelChartTab === "cost"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500"
                  )}
                >
                  Biaya
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-slate-50/80 border border-slate-100 px-3 py-2">
              <p className="text-[10px] font-medium text-slate-400">Rata-rata Efisiensi</p>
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

          <div className="h-32 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              {fuelChartTab === "efficiency" && efficiencySeries.length > 0 ? (
                <LineChart data={efficiencySeries} margin={{ top: 6, right: 8, left: 8, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value} km/L`, "Efisiensi"]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "11px",
                      fontWeight: 600,
                      padding: "6px 10px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="kmPerLiter"
                    stroke="#0B2F1B"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: "#10B981", stroke: "#0B2F1B", strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              ) : (
                <BarChart data={monthlyFuelCostSeries} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 600 }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(245, 158, 11, 0.08)", radius: 8 }}
                    formatter={(value: number) => [`Rp ${Number(value).toLocaleString("id-ID")}`, "Biaya BBM"]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "11px",
                      fontWeight: 600,
                      padding: "6px 10px",
                    }}
                  />
                  <Bar dataKey="total" radius={[6, 6, 4, 4]} maxBarSize={28}>
                    {monthlyFuelCostSeries.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={entry.isCurrent ? "#D97706" : "#F59E0B"}
                        fillOpacity={entry.total > 0 ? (entry.isCurrent ? 1 : 0.65) : 0.15}
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>
      ) : (
        <section className="relative z-10 bg-white border border-dashed border-slate-200 rounded-3xl p-6 text-center space-y-1.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <BarChart3 className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800">Belum Ada Data Konsumsi BBM</p>
          <p className="text-[11px] text-slate-400">
            Catat pengisian BBM di halaman Detail Unit untuk melihat grafik efisiensi & biaya.
          </p>
        </section>
      )}

      <BottomNav activeTab="other" />
    </div>
  );
}

