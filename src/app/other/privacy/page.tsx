"use client";

import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import {
  ShieldCheck,
  HardDrive,
  UserX,
  CloudOff,
  Bell,
  Database,
} from "lucide-react";

const PRIVACY_POINTS = [
  {
    icon: HardDrive,
    color: "bg-emerald-50 text-emerald-700",
    title: "Penyimpanan 100% Lokal",
    description:
      "Seluruh data yang Anda masukkan—termasuk data kendaraan, odometer, riwayat servis, catatan BBM, data pemilik, foto unit, dan dokumen—hanya disimpan secara lokal di memori internal perangkat Android Anda (IndexedDB).",
  },
  {
    icon: UserX,
    color: "bg-blue-50 text-blue-700",
    title: "Tanpa Login & Tanpa Akun",
    description:
      "MotoQ tidak memerlukan pendaftaran, login Google, alamat email, nomor telepon, maupun identitas akun apa pun. Anda dapat langsung menggunakan seluruh fitur aplikasi secara anonim.",
  },
  {
    icon: CloudOff,
    color: "bg-amber-50 text-amber-700",
    title: "Tidak Ada Sinkronisasi Cloud",
    description:
      "Aplikasi ini tidak terhubung ke server, Firebase, maupun layanan cloud pihak ketiga. Data Anda tidak pernah diunggah, dikirim, dibagikan, atau diproses di luar perangkat Anda.",
  },
  {
    icon: Bell,
    color: "bg-indigo-50 text-indigo-700",
    title: "Izin Perangkat Hanya untuk Fitur Lokal",
    description:
      "Izin notifikasi dan alarm hanya digunakan untuk menjadwalkan pengingat servis dan masa berlaku dokumen langsung di perangkat Anda. Akses galeri/file hanya digunakan saat Anda memilih foto unit atau melakukan backup/restore file .json.",
  },
  {
    icon: Database,
    color: "bg-slate-100 text-slate-700",
    title: "Kendali Penuh & Backup Mandiri",
    description:
      "Karena data tersimpan sepenuhnya di perangkat Anda, penghapusan aplikasi atau pembersihan data aplikasi akan menghapus data lokal. Gunakan menu Manajemen Database untuk mencadangkan (.json) atau menghapus seluruh data kapan saja.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">
            Kebijakan Privasi
          </h1>
          <p className="text-[11px] font-medium text-slate-400">
            Privacy Policy • MotoQ Offline Edition
          </p>
        </div>
      </StickyHeader>

      <section className="relative z-10 bg-white border border-slate-100 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[2.2px]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Privasi Anda Sepenuhnya Milik Anda
            </h2>
            <p className="text-[11px] text-slate-400">
              Berjalan lokal di Android tanpa pelacakan
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          MotoQ versi publik dirancang sebagai aplikasi <strong>offline-first</strong> yang
          berjalan sepenuhnya secara lokal di perangkat Android Anda. Kami tidak
          mengumpulkan, menyimpan, menjual, ataupun membagikan data pribadi
          pengguna dalam bentuk apa pun.
        </p>

        <div className="space-y-3.5 pt-2 border-t border-slate-100">
          {PRIVACY_POINTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl ${item.color} flex items-center justify-center shrink-0 mt-0.5`}
                >
                  <Icon className="w-4 h-4 stroke-[2.2px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-slate-900">{item.title}</h3>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Berlaku untuk MotoQ Offline v2.0</span>
          <span className="font-semibold text-slate-600">@vsl.vctm</span>
        </div>
      </section>

      <BottomNav activeTab="other" />
    </div>
  );
}

