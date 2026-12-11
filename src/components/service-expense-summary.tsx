"use client";

import { useMemo } from "react";
import { ServiceLog } from "@/lib/db";
import { Wallet } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  Cell,
} from "recharts";

interface ServiceExpenseSummaryProps {
  logs: ServiceLog[];
  title?: string;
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
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export function ServiceExpenseSummary({
  logs,
  title = "Pengeluaran Servis",
}: ServiceExpenseSummaryProps) {
  const { monthTotal, yearTotal, allTimeTotal, monthlySeries } = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    let mTotal = 0;
    let yTotal = 0;
    let total = 0;

    // Siapkan 6 bulan terakhir
    const buckets: Array<{ key: string; label: string; total: number; isCurrent: boolean }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(curYear, curMonth - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      buckets.push({
        key: `${y}-${m}`,
        label: MONTH_SHORT[m],
        total: 0,
        isCurrent: i === 0,
      });
    }

    for (const log of logs) {
      const cost = log.cost || 0;
      if (cost <= 0) continue;

      total += cost;
      const d = new Date(log.date);
      if (isNaN(d.getTime())) continue;

      const y = d.getFullYear();
      const m = d.getMonth();
      if (y === curYear) {
        yTotal += cost;
        if (m === curMonth) {
          mTotal += cost;
        }
      }

      const bucket = buckets.find((b) => b.key === `${y}-${m}`);
      if (bucket) {
        bucket.total += cost;
      }
    }

    return {
      monthTotal: mTotal,
      yearTotal: yTotal,
      allTimeTotal: total,
      monthlySeries: buckets,
    };
  }, [logs]);

  if (allTimeTotal <= 0) return null;

  return (
    <section className="relative z-10 bg-white border border-slate-100/90 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Wallet className="w-3.5 h-3.5 stroke-[2.2px]" />
          </div>
          <h2 className="text-xs font-bold text-slate-900">{title}</h2>
        </div>
        <span className="text-[10px] font-semibold text-slate-400">6 Bulan Terakhir</span>
      </div>

      {/* 3 Stat Pills */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-slate-50/80 border border-slate-100 px-2.5 py-2">
          <p className="text-[10px] font-medium text-slate-400">Bulan Ini</p>
          <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
            {formatCompactRp(monthTotal)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50/80 border border-slate-100 px-2.5 py-2">
          <p className="text-[10px] font-medium text-slate-400">Tahun Ini</p>
          <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
            {formatCompactRp(yearTotal)}
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50/60 border border-emerald-100/80 px-2.5 py-2">
          <p className="text-[10px] font-medium text-emerald-700/80">Total</p>
          <p className="text-xs font-extrabold text-emerald-900 truncate mt-0.5">
            {formatCompactRp(allTimeTotal)}
          </p>
        </div>
      </div>

      {/* Compact 6-Month Bar Chart */}
      <div className="h-28 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthlySeries} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 600 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(16, 185, 129, 0.08)", radius: 8 }}
              formatter={(value: number) => [`Rp ${Number(value).toLocaleString("id-ID")}`, "Biaya"]}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                fontSize: "11px",
                fontWeight: 600,
                padding: "6px 10px",
              }}
            />
            <Bar dataKey="total" radius={[6, 6, 4, 4]} maxBarSize={28}>
              {monthlySeries.map((entry) => (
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
    </section>
  );
}

