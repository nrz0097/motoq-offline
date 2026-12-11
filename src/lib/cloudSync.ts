"use client";

import {
  db,
  Vehicle,
  ServiceLog,
  VehicleDocument,
  ServiceCategory,
  DocumentCategory,
  Owner,
  FuelLog,
  FuelType,
} from "@/lib/db";
import {
  ReminderSettings,
  getReminderSettings,
  saveReminderSettings,
  syncScheduledNotifications,
} from "@/lib/reminders";

export interface MotoQBackupPayload {
  vehicles: Vehicle[];
  serviceLogs: ServiceLog[];
  documents: VehicleDocument[];
  serviceCategories?: ServiceCategory[];
  documentCategories?: DocumentCategory[];
  owners?: Owner[];
  fuelLogs?: FuelLog[];
  fuelTypes?: FuelType[];
  reminderSettings?: ReminderSettings;
  version: string;
  exportedAt: string;
}

export async function clearAllLocalData(): Promise<void> {
  await db.transaction(
    "rw",
    [
      db.vehicles,
      db.serviceLogs,
      db.documents,
      db.serviceCategories,
      db.documentCategories,
      db.owners,
      db.fuelLogs,
      db.fuelTypes,
    ],
    async () => {
      await db.vehicles.clear();
      await db.serviceLogs.clear();
      await db.documents.clear();
      await db.serviceCategories.clear();
      await db.documentCategories.clear();
      await db.owners.clear();
      await db.fuelLogs.clear();
      await db.fuelTypes.clear();
    }
  );
  await syncScheduledNotifications();
}

export async function exportAllLocalData(): Promise<MotoQBackupPayload> {
  const [
    vehicles,
    serviceLogs,
    documents,
    serviceCategories,
    documentCategories,
    owners,
    fuelLogs,
    fuelTypes,
  ] = await Promise.all([
    db.vehicles.toArray(),
    db.serviceLogs.toArray(),
    db.documents.toArray(),
    db.serviceCategories.toArray(),
    db.documentCategories.toArray(),
    db.owners.toArray(),
    db.fuelLogs.toArray(),
    db.fuelTypes.toArray(),
  ]);

  return {
    vehicles,
    serviceLogs,
    documents,
    serviceCategories,
    documentCategories,
    owners,
    fuelLogs,
    fuelTypes,
    reminderSettings: getReminderSettings(),
    version: "2.1",
    exportedAt: new Date().toISOString(),
  };
}

export async function restoreAllLocalData(
  data: Partial<MotoQBackupPayload>
): Promise<void> {
  if (
    !Array.isArray(data.vehicles) ||
    !Array.isArray(data.serviceLogs) ||
    !Array.isArray(data.documents)
  ) {
    throw new Error("Format cadangan tidak valid");
  }

  await db.transaction(
    "rw",
    [
      db.vehicles,
      db.serviceLogs,
      db.documents,
      db.serviceCategories,
      db.documentCategories,
      db.owners,
      db.fuelLogs,
      db.fuelTypes,
    ],
    async () => {
      await db.vehicles.clear();
      await db.serviceLogs.clear();
      await db.documents.clear();
      await db.serviceCategories.clear();
      await db.documentCategories.clear();
      await db.owners.clear();
      await db.fuelLogs.clear();
      await db.fuelTypes.clear();

      if (data.vehicles && data.vehicles.length > 0) {
        await db.vehicles.bulkAdd(data.vehicles);
      }
      if (data.serviceLogs && data.serviceLogs.length > 0) {
        await db.serviceLogs.bulkAdd(data.serviceLogs);
      }
      if (data.documents && data.documents.length > 0) {
        await db.documents.bulkAdd(data.documents);
      }
      if (Array.isArray(data.serviceCategories) && data.serviceCategories.length > 0) {
        await db.serviceCategories.bulkAdd(data.serviceCategories);
      }
      if (Array.isArray(data.documentCategories) && data.documentCategories.length > 0) {
        await db.documentCategories.bulkAdd(data.documentCategories);
      }
      if (Array.isArray(data.owners) && data.owners.length > 0) {
        await db.owners.bulkAdd(data.owners);
      }
      if (Array.isArray(data.fuelLogs) && data.fuelLogs.length > 0) {
        await db.fuelLogs.bulkAdd(data.fuelLogs);
      }
      if (Array.isArray(data.fuelTypes) && data.fuelTypes.length > 0) {
        await db.fuelTypes.bulkAdd(data.fuelTypes);
      }
    }
  );

  if (data.reminderSettings) {
    saveReminderSettings(data.reminderSettings);
  }

  await syncScheduledNotifications();
}
