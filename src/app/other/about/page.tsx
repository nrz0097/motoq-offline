"use client";

import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { ShieldCheck, Database, FileLock2, ChevronRight, AlertTriangle } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Tentang Aplikasi</h1>
          <p className="text-[11px] font-medium text-slate-400">Informasi & privasi MotoQ</p>
        </div>
      </StickyHeader>

      <section className="relative z-10 bg-white border border-slate-100 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center gap-3">
          <img
            src="/logo-motoq.png"
            alt="MotoQ"
            className="w-11 h-11 rounded-2xl object-cover shrink-0 shadow-xs border border-slate-100"
          />
          <div>
            <h2 className="text-sm font-bold text-slate-900">MotoQ Mobility OS</h2>
            <p className="text-[11px] text-slate-400">Manajemen Garasi, Servis & Dokumen</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          MotoQ adalah aplikasi Android lokal untuk memantau kondisi kendaraan, jadwal servis berkala berbasis odometer & waktu, catatan BBM, serta masa berlaku dokumen penting seperti STNK, pajak tahunan, dan SIM dalam satu aplikasi minimalis.
        </p>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 stroke-[2.2px]" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">100% Lokal & Offline</h3>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                Berjalan sepenuhnya di perangkat Android Anda tanpa perlu login akun dan tanpa sinkronisasi cloud.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4 stroke-[2.2px]" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Backup Mandiri (.json)</h3>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                Ekspor dan pulihkan data kapan saja secara mandiri melalui menu Manajemen Database.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 stroke-[2.2px]" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-700">Catatan Pengembangan (Vibecoding)</h3>
              <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                Aplikasi ini dibuat menggunakan metode vibecoding (berbantuan AI), sehingga masih ada kemungkinan terdapat bug, error tak terduga, atau ketidaksempurnaan lainnya. Pastikan rutin melakukan backup (.json) agar data Anda tetap aman.
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/other/privacy"
          className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-100 transition-colors group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white text-emerald-700 border border-slate-100 flex items-center justify-center shrink-0">
              <FileLock2 className="w-4 h-4 stroke-[2.2px]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">Kebijakan Privasi</p>
              <p className="text-[11px] text-slate-400 truncate">
                Baca detail privasi & penyimpanan lokal
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-[color,background-color,border-color,transform] shrink-0" />
        </Link>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium">Pembuat</span>
          <span className="font-bold text-slate-800">@vsl.vctm</span>
        </div>
      </section>

      <p className="relative z-10 text-center text-[11px] font-medium text-slate-400 pt-2">
        MotoQ Mobility OS • v2.0 Offline Android • @vsl.vctm
      </p>

      <BottomNav activeTab="other" />
    </div>
  );
}
