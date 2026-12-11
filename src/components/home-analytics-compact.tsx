"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ServiceLog, FuelLog } from "@/lib/db";
import { Wrench, Fuel } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  Cell,
} from "recharts";

interface HomeAnalyticsCompactProps {
  serviceLogs: ServiceLog[];
  fuelLogs: FuelLog[];
}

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

function formatCompactRp(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp ${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1)} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000)} rb`;
  }
  return `Rp ${value}`;
}

export function HomeAnalyticsCompact({
  serviceLogs,
  fuelLogs,
}: HomeAnalyticsCompactProps) {
  const { serviceTotal, serviceMonthly } = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    const buckets: Array<{ key: string; label: string; total: number; isCurrent: boolean }> = [];
    for (let i = 3; i >= 0; i--) {
      const d = new Date(curYear, curMonth - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: MONTH_SHORT[d.getMonth()],
        total: 0,
        isCurrent: i === 0,
      });
    }

    let sum = 0;
    for (const log of serviceLogs) {
      const cost = log.cost || 0;
      if (cost <= 0) continue;
      sum += cost;
      const d = new Date(log.date);
      if (isNaN(d.getTime())) continue;
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.total += cost;
    }

    return { serviceTotal: sum, serviceMonthly: buckets };
  }, [serviceLogs]);

  const { avgKmPerLiter, fuelCostTotal, efficiencySeries, fuelMonthly } = useMemo(() => {
    const costSum = fuelLogs.reduce((acc, f) => acc + (f.totalCost || 0), 0);

    const groupedByVehicle = new Map<number, FuelLog[]>();
    for (const fl of fuelLogs) {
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
            effPoints.push({ date: log.date, label: log.date.slice(5), kmPerLiter: kml });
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
    for (let i = 3; i >= 0; i--) {
      const d = new Date(curYear, curMonth - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: MONTH_SHORT[d.getMonth()],
        total: 0,
        isCurrent: i === 0,
      });
    }

    for (const log of fuelLogs) {
      const c = log.totalCost || 0;
      if (c <= 0) continue;
      const d = new Date(log.date);
      if (isNaN(d.getTime())) continue;
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.total += c;
    }

    return {
      avgKmPerLiter: literSum > 0 ? distSum / literSum : null,
      fuelCostTotal: costSum,
      efficiencySeries: effPoints.slice(-5),
      fuelMonthly: buckets,
    };
  }, [fuelLogs]);

  return (
    <section className="relative z-10 mt-3 grid grid-cols-2 gap-2">
      {/* Kolom 1: Grafik Pengeluaran Servis */}
      <Link
        href="/other/analisa"
        className="bg-white rounded-2xl p-3 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:border-emerald-200 transition-all active:scale-[0.99] flex flex-col justify-between gap-1.5"
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Wrench className="w-3 h-3 stroke-[2.2px]" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 truncate">Biaya Servis</span>
          </div>
        </div>

        <p className="text-xs font-extrabold text-slate-900 tracking-tight truncate">
          {serviceTotal > 0 ? formatCompactRp(serviceTotal) : "Rp 0"}
        </p>

        <div className="h-14 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={serviceMonthly} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 600 }}
                interval={0}
              />
              <Bar dataKey="total" radius={[4, 4, 2, 2]} maxBarSize={16}>
                {serviceMonthly.map((entry) => (
                  <Cell
                    key={entry.key}
                    fill={entry.isCurrent ? "#0B2F1B" : "#10B981"}
                    fillOpacity={entry.total > 0 ? (entry.isCurrent ? 1 : 0.65) : 0.15}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Link>

      {/* Kolom 2: Grafik Konsumsi / Biaya BBM */}
      <Link
        href="/other/analisa"
        className="bg-white rounded-2xl p-3 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:border-emerald-200 transition-all active:scale-[0.99] flex flex-col justify-between gap-1.5"
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Fuel className="w-3 h-3 stroke-[2.2px]" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 truncate">Analisa BBM</span>
          </div>
        </div>

        <p className="text-xs font-extrabold text-slate-900 tracking-tight truncate">
          {avgKmPerLiter !== null
            ? `${avgKmPerLiter.toFixed(1)} km/L`
            : fuelCostTotal > 0
            ? formatCompactRp(fuelCostTotal)
            : "Belum Ada"}
        </p>

        <div className="h-14 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {efficiencySeries.length >= 2 ? (
              <LineChart data={efficiencySeries} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 600 }}
                  interval="preserveStartEnd"
                />
                <Line
                  type="monotone"
                  dataKey="kmPerLiter"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: "#F59E0B", stroke: "#D97706", strokeWidth: 1 }}
                />
              </LineChart>
            ) : (
              <BarChart data={fuelMonthly} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 600 }}
                  interval={0}
                />
                <Bar dataKey="total" radius={[4, 4, 2, 2]} maxBarSize={16}>
                  {fuelMonthly.map((entry) => (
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
      </Link>
    </section>
  );
}

