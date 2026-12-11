"use client";

export type AppLogLevel = "info" | "warn" | "error";

export interface AppLogEntry {
  id: string;
  timestamp: string;
  level: AppLogLevel;
  source: string;
  message: string;
  detail?: string;
}

const LOGS_STORAGE_KEY = "motoq_app_logs";
const MAX_LOGS = 200;

let isCaptureInitialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

function safeStringify(arg: unknown): string {
  if (arg instanceof Error) {
    return arg.stack ? `${arg.message}\n${arg.stack}` : arg.message;
  }
  if (typeof arg === "string") return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

export function getAppLogs(): AppLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addAppLog(
  level: AppLogLevel,
  message: string,
  detail?: string,
  source = "app"
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getAppLogs();
    const entry: AppLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      level,
      source,
      message,
      detail,
    };
    const next = [entry, ...existing].slice(0, MAX_LOGS);
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(next));
    notifyListeners();
  } catch {
    // ignore storage quota issues
  }
}

export function clearAppLogs(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LOGS_STORAGE_KEY);
  notifyListeners();
}

export function subscribeAppLogs(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function initGlobalErrorCapture(): void {
  if (typeof window === "undefined" || isCaptureInitialized) return;
  isCaptureInitialized = true;

  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);

  console.error = (...args: unknown[]) => {
    originalError(...args);
    const msg = args.map(safeStringify).join(" ");
    addAppLog("error", msg.slice(0, 300), msg.length > 300 ? msg : undefined, "console.error");
  };

  console.warn = (...args: unknown[]) => {
    originalWarn(...args);
    const msg = args.map(safeStringify).join(" ");
    addAppLog("warn", msg.slice(0, 300), msg.length > 300 ? msg : undefined, "console.warn");
  };

  window.addEventListener("error", (event) => {
    const detail = event.error instanceof Error ? event.error.stack : `${event.filename}:${event.lineno}`;
    addAppLog("error", event.message || "Uncaught error", detail, "window.error");
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reasonText = safeStringify(event.reason);
    addAppLog("error", `Unhandled Promise Rejection: ${reasonText.slice(0, 220)}`, reasonText, "promise");
  });
}

