"use client";

import Dexie, { type Table } from "dexie";
import { Capacitor } from "@capacitor/core";
import {
  Vehicle,
  ServiceLog,
  ServiceItem,
  VehicleDocument,
  DocumentHistory,
  Reminder,
} from "@/types";

/**
 * MotoQ Database Architecture
 * Provides an offline-first storage engine that works identically on:
 * 1. Web Preview (IndexedDB with Dexie v4)
 * 2. Native Android APK (Capacitor Native Webview)
 */
export class MotoQDatabase extends Dexie {
  vehicles!: Table<Vehicle, string>;
  serviceLogs!: Table<ServiceLog, string>;
  serviceItems!: Table<ServiceItem, string>;
  documents!: Table<VehicleDocument, string>;
  documentHistories!: Table<DocumentHistory, string>;
  reminders!: Table<Reminder, string>;

  constructor() {
    super("MotoQ_VaultDB");

    this.version(1).stores({
      vehicles: "id, user_id, nickname, license_plate, current_odometer, type, created_at",
      serviceLogs: "id, user_id, vehicle_id, service_date, odometer_at_service, category, created_at",
      serviceItems: "id, user_id, service_log_id, item_name, item_type, created_at",
      documents: "id, user_id, vehicle_id, doc_type, expiry_date, created_at",
      documentHistories: "id, user_id, document_id, renewal_date, created_at",
      reminders: "id, user_id, vehicle_id, source_type, target_date, target_odometer, is_completed, created_at",
    });
  }
}

// Singleton database instance
export const db = new MotoQDatabase();

/**
 * Generate a cryptographically secure UUID v4 string
 * Compatible with modern browser and native mobile runtimes
 */
export function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Check platform environment
 */
export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

/**
 * Transaction helper for atomic operations
 */
export async function runTransaction<T>(
  tables: Table<any, any>[],
  mode: "r" | "rw",
  fn: () => Promise<T>
): Promise<T> {
  return db.transaction(mode, tables, fn);
}

