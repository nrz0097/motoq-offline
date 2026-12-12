"use client";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { db, ServiceLog } from "@/lib/db";
import { addAppLog } from "@/lib/logger";

const REMINDER_CHANNEL_ID = "motoq-reminders";

export function parseNotifyTime(notifyTime: string): { hour: number; minute: number } {
  const [hourStr, minStr] = (notifyTime || "08:00").split(":");
  const parsedHour = Number.parseInt(hourStr, 10);
  const parsedMinute = Number.parseInt(minStr, 10);
  return {
    hour: Number.isNaN(parsedHour) ? 8 : Math.min(23, Math.max(0, parsedHour)),
    minute: Number.isNaN(parsedMinute) ? 0 : Math.min(59, Math.max(0, parsedMinute)),
  };
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildLocalTriggerDate(
  dateStr: string,
  daysBefore: number,
  hour: number,
  minute: number
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    const fallback = new Date(dateStr);
    if (isNaN(fallback.getTime())) return null;
    fallback.setDate(fallback.getDate() - daysBefore);
    fallback.setHours(hour, minute, 0, 0);
    return fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const trigger = new Date(year, month, day - daysBefore, hour, minute, 0, 0);
  return isNaN(trigger.getTime()) ? null : trigger;
}

async function ensureReminderChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: "Pengingat MotoQ",
      description: "Notifikasi jadwal update odometer dan masa berlaku dokumen",
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Abaikan jika channel sudah ada atau platform tidak mendukung
  }
}

export interface ServiceItemStatus {
  description: string;
  lastOdometer: number;
  interval: number;
  targetOdo: number;
  remainingKm: number;
  timeIntervalMonths?: number;
  targetDate?: string;
  remainingDays?: number;
  dueReason?: "km" | "time" | null;
  healthPercent: number;
  isDue: boolean;
}

/**
 * Mengelompokkan riwayat servis per jenis/deskripsi servis, lalu mengambil catatan
 * terakhir dari masing-masing jenis dan mengurutkannya dari yang paling mendesak
 * (berdasarkan mana yang tercapai lebih dulu: kilometer atau waktu bulan).
 */
export function getVehicleServiceStatuses(
  vehicleLogs: ServiceLog[],
  currentOdo: number
): ServiceItemStatus[] {
  if (vehicleLogs.length === 0) return [];

  const latestByType = new Map<string, ServiceLog>();
  const sorted = [...vehicleLogs].sort((a, b) => {
    if (b.odometer !== a.odometer) return b.odometer - a.odometer;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  for (const log of sorted) {
    const key = (log.description || "Servis Rutin").trim().toLowerCase();
    if (!latestByType.has(key)) {
      latestByType.set(key, log);
    }
  }

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return Array.from(latestByType.values())
    .map((log) => {
      const interval = log.nextInterval || 4000;
      const targetOdo = log.odometer + interval;
      const distanceUsed = Math.max(0, currentOdo - log.odometer);
      const remainingKm = targetOdo - currentOdo;
      const kmHealth = Math.max(
        0,
        Math.min(100, Math.round(((interval - distanceUsed) / interval) * 100))
      );
      const kmDue = currentOdo >= targetOdo;

      let timeIntervalMonths: number | undefined;
      let targetDate: string | undefined;
      let remainingDays: number | undefined;
      let timeHealth = 100;
      let timeDue = false;

      if (log.timeIntervalMonths && log.timeIntervalMonths > 0) {
        const startDate = buildLocalTriggerDate(log.date, 0, 0, 0);
        if (startDate) {
          timeIntervalMonths = log.timeIntervalMonths;
          const targetDateObj = new Date(
            startDate.getFullYear(),
            startDate.getMonth() + timeIntervalMonths,
            startDate.getDate()
          );
          targetDate = formatLocalDateKey(targetDateObj);
          const totalDays = Math.max(
            1,
            Math.round((targetDateObj.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
          );
          remainingDays = Math.ceil(
            (targetDateObj.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
          );
          timeHealth = Math.max(
            0,
            Math.min(100, Math.round((remainingDays / totalDays) * 100))
          );
          timeDue = remainingDays <= 0;
        }
      }

      const healthPercent = Math.min(kmHealth, timeHealth);
      const isDue = kmDue || timeDue;
      const dueReason: "km" | "time" | null = kmDue ? "km" : timeDue ? "time" : null;

      return {
        description: (log.description || "Servis Rutin").trim(),
        lastOdometer: log.odometer,
        interval,
        targetOdo,
        remainingKm,
        timeIntervalMonths,
        targetDate,
        remainingDays,
        dueReason,
        healthPercent,
        isDue,
      };
    })
    .sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      if (a.healthPercent !== b.healthPercent) return a.healthPercent - b.healthPercent;
      return a.remainingKm - b.remainingKm;
    });
}

export function getMostUrgentServiceStatus(
  vehicleLogs: ServiceLog[],
  currentOdo: number
): ServiceItemStatus | null {
  return getVehicleServiceStatuses(vehicleLogs, currentOdo)[0] || null;
}

export interface ReminderSettings {
  enabled: boolean;
  notifyTime: string; // HH:mm
  notifyDays: number[]; // 0 (Min) - 6 (Sab)
  odoReminderEnabled: boolean;
  odoCheckIntervalDays: number; // 7 | 14
  serviceLeadKm: number; // 200 | 350 | 500
  docReminderEnabled: boolean;
}

export const DOC_MILESTONES = [30, 7, 3, 2, 1, 0] as const;

const SETTINGS_KEY = "motoq_reminder_settings";
const LAST_NOTIFIED_DATE_KEY = "motoq_last_notified_date";
const INITIAL_PERM_REQUESTED_KEY = "motoq_initial_notif_perm_requested";

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  notifyTime: "08:00",
  notifyDays: [0, 1, 2, 3, 4, 5, 6],
  odoReminderEnabled: true,
  odoCheckIntervalDays: 7,
  serviceLeadKm: 350,
  docReminderEnabled: true,
};

export function getReminderSettings(): ReminderSettings {
  if (typeof window === "undefined") return DEFAULT_REMINDER_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_REMINDER_SETTINGS,
      ...parsed,
      notifyDays: Array.isArray(parsed.notifyDays)
        ? parsed.notifyDays
        : DEFAULT_REMINDER_SETTINGS.notifyDays,
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function getNotificationPermissionStatus(): Promise<
  "granted" | "denied" | "prompt" | "unsupported"
> {
  if (typeof window === "undefined") return "unsupported";

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === "granted") return "granted";
      if (res.display === "denied") return "denied";
      return "prompt";
    } catch {
      return "unsupported";
    }
  }

  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  return "prompt";
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === "granted";
    } catch {
      return false;
    }
  }

  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  const res = await Notification.requestPermission();
  return res === "granted";
}

/**
 * Minta izin notifikasi & alarm tepat waktu (Android 12+) sekali saja
 * saat aplikasi pertama kali dibuka setelah diinstall.
 */
export async function requestInitialAndroidNotificationPermissions(): Promise<void> {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) return;
  if (localStorage.getItem(INITIAL_PERM_REQUESTED_KEY) === "true") return;

  // Tandai lebih dulu agar tidak berulang jika activity restart saat kembali dari layar pengaturan alarm
  localStorage.setItem(INITIAL_PERM_REQUESTED_KEY, "true");

  try {
    await ensureReminderChannel();

    const perm = await LocalNotifications.checkPermissions();
    let isNotifGranted = perm.display === "granted";

    if (!isNotifGranted) {
      const requested = await LocalNotifications.requestPermissions();
      isNotifGranted = requested.display === "granted";
    }

    if (isNotifGranted) {
      const exactStatus = await LocalNotifications.checkExactNotificationSetting().catch(() => null);
      if (exactStatus && exactStatus.exact_alarm !== "granted") {
        await LocalNotifications.changeExactNotificationSetting().catch(() => null);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    addAppLog("warn", `Gagal meminta izin awal notifikasi/alarm: ${msg}`, undefined, "reminders");
  }
}

export async function sendImmediateNotification(
  title: string,
  body: string,
  notifId = Math.floor(Date.now() % 1000000) + 1000
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== "granted") return false;

      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifId,
            title,
            body,
            schedule: { at: new Date(Date.now() + 300) },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (!("Notification" in window) || Notification.permission !== "granted") {
    return false;
  }

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: "/icon-192x192.png",
        });
        return true;
      }
    }
    new Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}

/**
 * Cara 3: Cek langsung setelah user melakukan Update Odometer
 */
export async function checkOdometerServiceAlert(
  vehicleId: number,
  newOdo: number,
  vehicleName: string
): Promise<{ level: "due" | "warning" | "ok"; message?: string }> {
  const settings = getReminderSettings();

  const logs = await db.serviceLogs
    .where("vehicleId")
    .equals(vehicleId)
    .toArray();

  const statuses = getVehicleServiceStatuses(logs, newOdo);
  const urgent = statuses[0];
  if (!urgent) return { level: "ok" };

  if (urgent.isDue) {
    const dueCount = statuses.filter((s) => s.isDue).length;
    const extra = dueCount > 1 ? ` (+${dueCount - 1} lainnya)` : "";
    const msg = `${vehicleName}: ${urgent.description} mencapai target (${urgent.targetOdo.toLocaleString("id-ID")} km)${extra}.`;
    if (settings.enabled) {
      await sendImmediateNotification("Waktunya Servis • MotoQ", msg, 9000 + vehicleId);
    }
    return { level: "due", message: msg };
  }

  if (urgent.remainingKm <= settings.serviceLeadKm) {
    const msg = `${vehicleName}: ${urgent.description} tinggal ${urgent.remainingKm.toLocaleString("id-ID")} km lagi.`;
    if (settings.enabled) {
      await sendImmediateNotification("Servis Segera Tiba • MotoQ", msg, 9100 + vehicleId);
    }
    return { level: "warning", message: msg };
  }

  return { level: "ok" };
}

/**
 * Sinkronisasi jadwal push notification lokal:
 * - Di Capacitor Android Native: menjadwalkan alarm background OS via @capacitor/local-notifications
 * - Di Web/PWA: memicu pengecekan foreground saat aplikasi dibuka melewati jam yang diatur
 */
export async function syncScheduledNotifications(): Promise<void> {
  if (typeof window === "undefined") return;
  const settings = getReminderSettings();

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureReminderChannel();
      const perm = await LocalNotifications.checkPermissions();
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications });
      }

      if (!settings.enabled || perm.display !== "granted") {
        addAppLog(
          "info",
          `Jadwal notifikasi dilewati (enabled=${settings.enabled}, perm=${perm.display})`,
          undefined,
          "reminders"
        );
        return;
      }

      const { hour, minute } = parseNotifyTime(settings.notifyTime);

      const [vehicles, docs] = await Promise.all([
        db.vehicles.toArray(),
        db.documents.toArray(),
      ]);

      const toSchedule: Array<{
        id: number;
        title: string;
        body: string;
        channelId?: string;
        schedule: {
          on?: { weekday: number; hour: number; minute: number; second: number };
          repeats?: boolean;
          at?: Date;
          allowWhileIdle?: boolean;
        };
      }> = [];

      // 1. Jadwal Pengingat Update Odometer (Cara 1) sesuai hari & jam pilihan user
      if (settings.odoReminderEnabled && vehicles.length > 0 && settings.notifyDays.length > 0) {
        settings.notifyDays.forEach((jsDay) => {
          // Capacitor weekday: 1 = Sunday, 2 = Monday, ..., 7 = Saturday
          const capWeekday = jsDay + 1;
          toSchedule.push({
            id: 100 + capWeekday,
            title: "Waktunya Cek Odometer • MotoQ",
            body: "Perbarui odometer kendaraan Anda agar pengingat servis tetap akurat.",
            channelId: REMINDER_CHANNEL_ID,
            schedule: {
              on: { weekday: capWeekday, hour, minute, second: 0 },
              repeats: true,
              allowWhileIdle: true,
            },
          });
        });
      }

      // 2. Jadwal Pengingat Dokumen (H-30, H-7, H-3, H-2, H-1, Hari H)
      if (settings.docReminderEnabled) {
        const now = new Date();
        docs.forEach((doc) => {
          if (!doc.expirationDate || !doc.id) return;
          const veh = vehicles.find((v) => v.id === doc.vehicleId);
          const isOwnerDoc = doc.scope === "owner" || !doc.vehicleId;
          const vehLabel = isOwnerDoc ? doc.ownerName || "Pemilik" : veh?.name || "Unit";

          DOC_MILESTONES.forEach((daysBefore) => {
            const triggerDate = buildLocalTriggerDate(
              doc.expirationDate!,
              daysBefore,
              hour,
              minute
            );
            if (!triggerDate) return;

            if (triggerDate.getTime() > now.getTime()) {
              const notifId = 10000 + doc.id! * 100 + daysBefore;
              const body =
                daysBefore === 0
                  ? `${doc.type} (${vehLabel}) berakhir HARI INI.`
                  : `${doc.type} (${vehLabel}) berakhir dalam ${daysBefore} hari (H-${daysBefore}).`;

              toSchedule.push({
                id: notifId,
                title: "Pengingat Dokumen • MotoQ",
                body,
                channelId: REMINDER_CHANNEL_ID,
                schedule: { at: triggerDate, allowWhileIdle: true },
              });
            }
          });
        });
      }

      if (toSchedule.length > 0) {
        await LocalNotifications.schedule({ notifications: toSchedule });
      }
      const exactStatus = await LocalNotifications.checkExactNotificationSetting().catch(() => null);
      addAppLog(
        "info",
        `Terjadwal ${toSchedule.length} notifikasi untuk jam ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} (exact_alarm=${exactStatus?.exact_alarm || "unknown"})`,
        undefined,
        "reminders"
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Gagal menjadwalkan notifikasi Capacitor", err);
      addAppLog("error", `Gagal menjadwalkan notifikasi: ${msg}`, err instanceof Error ? err.stack : msg, "reminders");
    }
    return;
  }

  // Fallback Web / PWA check
  await checkAndFireWebNotifications();
}

/**
 * Web/PWA: cek ketika aplikasi dibuka melewati jam & hari yang diatur (maks 1x per hari)
 */
export async function checkAndFireWebNotifications(): Promise<void> {
  if (typeof window === "undefined" || Capacitor.isNativePlatform()) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const settings = getReminderSettings();
  if (!settings.enabled) return;

  const now = new Date();
  const todayKey = formatLocalDateKey(now);
  if (localStorage.getItem(LAST_NOTIFIED_DATE_KEY) === todayKey) return;

  const currentDay = now.getDay();
  if (!settings.notifyDays.includes(currentDay)) return;

  const { hour, minute } = parseNotifyTime(settings.notifyTime);
  const targetMin = hour * 60 + minute;
  const currentMin = now.getHours() * 60 + now.getMinutes();

  if (currentMin < targetMin) return;

  const [vehicles, docs] = await Promise.all([
    db.vehicles.toArray(),
    db.documents.toArray(),
  ]);

  let sentAny = false;

  // Cara 1: Cek unit yang belum update odometer melebihi odoCheckIntervalDays
  if (settings.odoReminderEnabled) {
    const staleVehicles = vehicles.filter((v) => {
      if (!v.lastOdometerUpdatedAt) return true;
      const diffDays =
        (now.getTime() - new Date(v.lastOdometerUpdatedAt).getTime()) /
        (1000 * 60 * 60 * 24);
      return diffDays >= settings.odoCheckIntervalDays;
    });

    if (staleVehicles.length > 0) {
      const names = staleVehicles.map((v) => v.name).slice(0, 2).join(", ");
      await sendImmediateNotification(
        "Waktunya Update Odometer • MotoQ",
        `Yuk perbarui kilometer untuk ${names}.`,
        2001
      );
      sentAny = true;
    }
  }

  // Dokumen: H-30, H-7, H-3, H-2, H-1, Hari H
  if (settings.docReminderEnabled) {
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (const doc of docs) {
      if (!doc.expirationDate) continue;
      const exp = buildLocalTriggerDate(doc.expirationDate, 0, 0, 0);
      if (!exp) continue;

      const diffDays = Math.round(
        (exp.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
      );

      if ((DOC_MILESTONES as readonly number[]).includes(diffDays)) {
        const veh = vehicles.find((v) => v.id === doc.vehicleId);
        const vehLabel = veh?.name || "Unit";
        const body =
          diffDays === 0
            ? `${doc.type} (${vehLabel}) berakhir HARI INI.`
            : `${doc.type} (${vehLabel}) berakhir dalam ${diffDays} hari (H-${diffDays}).`;

        await sendImmediateNotification(
          "Pengingat Dokumen • MotoQ",
          body,
          3000 + (doc.id || 0)
        );
        sentAny = true;
      }
    }
  }

  if (sentAny) {
    localStorage.setItem(LAST_NOTIFIED_DATE_KEY, todayKey);
  }
}

