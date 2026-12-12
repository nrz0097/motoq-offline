"use client";

import { useState, useEffect } from "react";
import {
  ReminderSettings,
  DEFAULT_REMINDER_SETTINGS,
  getReminderSettings,
  saveReminderSettings,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendImmediateNotification,
  syncScheduledNotifications,
} from "@/lib/reminders";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Clock, Send } from "lucide-react";
import { cn } from "@/lib/utils";

const DAY_OPTIONS = [
  { day: 1, label: "Sen" },
  { day: 2, label: "Sel" },
  { day: 3, label: "Rab" },
  { day: 4, label: "Kam" },
  { day: 5, label: "Jum" },
  { day: 6, label: "Sab" },
  { day: 0, label: "Min" },
];

export default function RemindersSettingsPage() {
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER_SETTINGS);
  const [permStatus, setPermStatus] = useState<"granted" | "denied" | "prompt" | "unsupported">("prompt");
  const { toast } = useToast();

  useEffect(() => {
    const loadPermission = async () => {
      const perm = await getNotificationPermissionStatus();
      setPermStatus(perm);
    };
    loadPermission();
    setSettings(getReminderSettings());
  }, []);

  const updateSettings = async (partial: Partial<ReminderSettings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    saveReminderSettings(next);
    await syncScheduledNotifications();
  };

  const handleToggleMasterNotification = async (checked: boolean) => {
    if (!checked) {
      await updateSettings({ enabled: false });
      toast({
        title: "Notifikasi Dinonaktifkan",
      });
      return;
    }

    if (permStatus !== "granted") {
      const granted = await requestNotificationPermission();
      const updatedPerm = await getNotificationPermissionStatus();
      setPermStatus(updatedPerm);
      if (!granted) {
        toast({
          variant: "destructive",
          title: "Izin Notifikasi Ditolak",
          description: "Aktifkan izin notifikasi di pengaturan perangkat / browser.",
        });
        return;
      }
    }
    await updateSettings({ enabled: true });
    toast({
      title: "Push Notification Lokal Aktif",
    });
  };

  const handleToggleDay = async (day: number) => {
    const exists = settings.notifyDays.includes(day);
    const nextDays = exists
      ? settings.notifyDays.filter((d) => d !== day)
      : [...settings.notifyDays, day];

    if (nextDays.length === 0) {
      toast({
        variant: "destructive",
        title: "Pilih minimal 1 hari aktif",
      });
      return;
    }

    await updateSettings({ notifyDays: nextDays });
  };

  const handleTestNotification = async () => {
    if (permStatus !== "granted") {
      const granted = await requestNotificationPermission();
      const updatedPerm = await getNotificationPermissionStatus();
      setPermStatus(updatedPerm);
      if (!granted) {
        toast({
          variant: "destructive",
          title: "Izin notifikasi belum diberikan",
        });
        return;
      }
    }

    const ok = await sendImmediateNotification(
      "Tes Pengingat • MotoQ",
      "Push notification lokal siap mengingatkan odometer & dokumen Anda."
    );
    if (ok) {
      toast({ title: "Notifikasi percobaan dikirim" });
    } else {
      toast({
        variant: "destructive",
        title: "Perangkat tidak mendukung notifikasi web",
      });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-5 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Pengaturan Reminder</h1>
          <p className="text-[11px] font-medium text-slate-400">
            Notifikasi lokal Android & PWA
          </p>
        </div>
      </StickyHeader>

      {/* 1. Master Push Notification & Jadwal */}
      <section className="relative z-10 bg-white border border-slate-100 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xs font-bold text-slate-900">Push Notification Lokal</h2>
            <p className="text-[11px] text-slate-400">
              {permStatus === "granted"
                ? "Izin notifikasi perangkat aktif"
                : permStatus === "denied"
                ? "Izin diblokir di pengaturan perangkat"
                : "Aktifkan untuk menerima pengingat otomatis"}
            </p>
          </div>
          <Switch
            checked={settings.enabled && permStatus === "granted"}
            onCheckedChange={handleToggleMasterNotification}
          />
        </div>

        {/* Jam & Hari Notifikasi */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-xs font-bold text-slate-800">Jam Notifikasi</span>
            </div>
            <Input
              type="time"
              value={settings.notifyTime}
              onChange={(e) => updateSettings({ notifyTime: e.target.value || "08:00" })}
              className="w-28 h-9 rounded-xl text-xs font-bold text-center border-slate-200 bg-slate-50/70"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-800 block">Hari Aktif</span>
            <div className="grid grid-cols-7 gap-1">
              {DAY_OPTIONS.map((opt) => {
                const active = settings.notifyDays.includes(opt.day);
                return (
                  <button
                    key={opt.day}
                    type="button"
                    onClick={() => handleToggleDay(opt.day)}
                    className={cn(
                      "h-8 rounded-xl text-[11px] font-bold border transition-colors duration-150",
                      active
                        ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                        : "bg-slate-50 text-slate-500 border-slate-200/80 hover:border-slate-300"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestNotification}
            className="w-full h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors duration-150"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Tes Push Notification</span>
          </button>
        </div>
      </section>

      {/* 2. Pengingat Odometer (Cara 1 & Cara 3) */}
      <section className="relative z-10 bg-white border border-slate-100 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xs font-bold text-slate-900">Pengingat Update Odometer</h2>
            <p className="text-[11px] text-slate-400">
              Ingatkan berkala jika odometer lama tidak diperbarui
            </p>
          </div>
          <Switch
            checked={settings.odoReminderEnabled}
            onCheckedChange={(v) => updateSettings({ odoReminderEnabled: v })}
          />
        </div>

        {settings.odoReminderEnabled && (
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 block">
              Ingatkan jika belum update selama:
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[7, 14].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => updateSettings({ odoCheckIntervalDays: days })}
                  className={cn(
                    "py-2 rounded-xl text-xs font-bold border transition-colors duration-150",
                    settings.odoCheckIntervalDays === days
                      ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  Setiap {days} Hari
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2 pt-3 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-800">
            Ambang Peringatan Servis (Saat Update KM & Beranda)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[200, 350, 500].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => {
                  updateSettings({ serviceLeadKm: km });
                  toast({ title: `Ambang pengingat servis diatur ke ${km} km` });
                }}
                className={cn(
                  "py-2 rounded-xl text-xs font-bold border transition-colors duration-150",
                  settings.serviceLeadKm === km
                    ? "bg-[#0B2F1B] text-white border-[#0B2F1B]"
                    : "bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-300"
                )}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Pengingat Dokumen */}
      <section className="relative z-10 bg-white border border-slate-100 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xs font-bold text-slate-900">Pengingat Dokumen & Pajak</h2>
            <p className="text-[11px] text-slate-400">
              Jadwal default: H-30, H-7, H-3, H-2, H-1, dan Hari H
            </p>
          </div>
          <Switch
            checked={settings.docReminderEnabled}
            onCheckedChange={(v) => updateSettings({ docReminderEnabled: v })}
          />
        </div>
      </section>

      <BottomNav activeTab="other" />
    </div>
  );
}
