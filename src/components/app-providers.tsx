"use client";

import React, { useEffect } from "react";
import { runMigrations } from "@/db";
import { seedDummyData } from "@/lib/seed";
import {
  syncScheduledNotifications,
  checkAndFireWebNotifications,
  requestInitialAndroidNotificationPermissions,
} from "@/lib/reminders";
import { getSavedTheme, applyTheme } from "@/lib/theme";
import { initGlobalErrorCapture } from "@/lib/logger";
import { SplashAndOnboarding } from "@/components/splash-and-onboarding";

export function AppProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Tangkap semua log & error global secara otomatis
    initGlobalErrorCapture();

    // Terapkan tema tersimpan & dengarkan perubahan tema sistem
    applyTheme(getSavedTheme());
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => {
      if (getSavedTheme() === "system") {
        applyTheme("system");
      }
    };
    mediaQuery.addEventListener("change", handleSystemThemeChange);

    // Otomatis siapkan data dummy jika database kosong, lalu jalankan migrasi & sinkron notifikasi
    const initApp = async () => {
      const skipSeed =
        typeof window !== "undefined" &&
        localStorage.getItem("motoq_skip_seed") === "true";
      if (!skipSeed) {
        await seedDummyData(false);
      }
      await runMigrations();
      await requestInitialAndroidNotificationPermissions();
      await syncScheduledNotifications();
    };
    initApp();

    const intervalId = setInterval(() => {
      checkAndFireWebNotifications();
    }, 60000);

    return () => {
      clearInterval(intervalId);
      mediaQuery.removeEventListener("change", handleSystemThemeChange);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-[95] bg-white dark:bg-[#090F0C] pointer-events-none"
        style={{ height: "var(--safe-area-inset-top, 0px)" }}
      />
      <SplashAndOnboarding />
      {children}
    </>
  );
}

