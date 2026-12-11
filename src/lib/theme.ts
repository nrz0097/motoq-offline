"use client";

import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

export type ThemeMode = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "motoq_theme";

export function getSavedTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  const val = localStorage.getItem(THEME_STORAGE_KEY);
  if (val === "light" || val === "dark" || val === "system") return val;
  return "system";
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(THEME_STORAGE_KEY, mode);

  const isDark = resolveIsDark(mode);
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);

  const colorHex = isDark ? "#090F0C" : "#FFFFFF";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", colorHex);
  }

  if (Capacitor.isNativePlatform()) {
    (
      window as unknown as {
        MotoQSystemBar?: { setBackgroundColor: (c: string, isLightBg: boolean) => void };
      }
    ).MotoQSystemBar?.setBackgroundColor(colorHex, !isDark);
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: colorHex }).catch(() => {});
  }
}
