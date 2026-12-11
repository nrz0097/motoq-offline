"use client";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Reminder, ReminderStatus, Vehicle } from "@/types";
import { reminderRepo } from "@/db";

export class ReminderService {
  /**
   * Calculate status color according to PRD FR-4.1:
   * - GREEN: Safe (> 14 days and > 500 KM)
   * - YELLOW: Approaching (<= 14 days or remaining KM <= 500 KM)
   * - RED: Overdue (past deadline date or current odometer >= target odometer)
   */
  evaluateStatus(
    reminder: Reminder,
    currentOdometer: number = 0
  ): { status: ReminderStatus; message: string; diffDays?: number; diffKm?: number } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let diffDays: number | undefined;
    let diffKm: number | undefined;

    let isDateOverdue = false;
    let isDateApproaching = false;

    if (reminder.target_date) {
      const target = new Date(reminder.target_date);
      target.setHours(0, 0, 0, 0);
      const diffMs = target.getTime() - today.getTime();
      diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        isDateOverdue = true;
      } else if (diffDays <= 14) {
        isDateApproaching = true;
      }
    }

    let isKmOverdue = false;
    let isKmApproaching = false;

    if (reminder.target_odometer) {
      diffKm = reminder.target_odometer - currentOdometer;
      if (diffKm <= 0) {
        isKmOverdue = true;
      } else if (diffKm <= 500) {
        isKmApproaching = true;
      }
    }

    if (isDateOverdue || isKmOverdue) {
      const msg = isKmOverdue && diffKm !== undefined
        ? `Lewat ${Math.abs(diffKm).toLocaleString("id-ID")} km`
        : `Terlambat ${Math.abs(diffDays || 0)} hari`;
      return { status: "RED", message: msg, diffDays, diffKm };
    }

    if (isDateApproaching || isKmApproaching) {
      const msg = isKmApproaching && diffKm !== undefined
        ? `Sisa ${diffKm.toLocaleString("id-ID")} km lagi`
        : `Sisa ${diffDays} hari lagi`;
      return { status: "YELLOW", message: msg, diffDays, diffKm };
    }

    const msg = diffDays !== undefined
      ? `Jatuh tempo dalam ${diffDays} hari`
      : diffKm !== undefined
      ? `Sisa ${diffKm.toLocaleString("id-ID")} km`
      : "Terjadwal";

    return { status: "GREEN", message: msg, diffDays, diffKm };
  }

  /**
   * Schedule Android Local Notification using Capacitor plugin
   * (Executed outside SQLite transaction blocks as per PRD rule FR-4.2)
   */
  async scheduleLocalNotification(reminder: Reminder, vehicleName?: string): Promise<void> {
    if (!Capacitor.isNativePlatform() || !reminder.target_date) return;

    try {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== "granted") return;

      const notifId = Math.floor(Math.random() * 1000000);
      const scheduleDate = new Date(reminder.target_date);
      scheduleDate.setHours(8, 0, 0, 0); // Trigger at 08:00 AM

      if (scheduleDate.getTime() > Date.now()) {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: notifId,
              title: `Pengingat MotoQ: ${vehicleName || "Kendaraan"}`,
              body: `${reminder.title} jatuh tempo pada ${reminder.target_date}`,
              schedule: { at: scheduleDate },
              sound: "beep.wav",
              smallIcon: "res://drawable/ic_stat_motoq",
            },
          ],
        });
      }
    } catch (err) {
      console.warn("Local notification scheduling failed:", err);
    }
  }
}

export const reminderService = new ReminderService();

