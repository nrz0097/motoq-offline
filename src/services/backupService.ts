"use client";

import { db, SCHEMA_VERSION } from "@/db";

export interface BackupBundle {
  version: number;
  app: string;
  exported_at: string;
  data: {
    vehicles: any[];
    serviceLogs: any[];
    serviceItems: any[];
    documents: any[];
    documentHistories: any[];
    reminders: any[];
  };
}

export class BackupService {
  /**
   * Export all database tables into a validated JSON backup bundle
   */
  async exportBackup(): Promise<BackupBundle> {
    const [vehicles, serviceLogs, serviceItems, documents, documentHistories, reminders] =
      await Promise.all([
        db.vehicles.toArray(),
        db.serviceLogs.toArray(),
        db.serviceItems.toArray(),
        db.documents.toArray(),
        db.documentHistories.toArray(),
        db.reminders.toArray(),
      ]);

    const bundle: BackupBundle = {
      version: SCHEMA_VERSION,
      app: "MotoQ_GarageVault",
      exported_at: new Date().toISOString(),
      data: {
        vehicles,
        serviceLogs,
        serviceItems,
        documents,
        documentHistories,
        reminders,
      },
    };

    return bundle;
  }

  /**
   * Download backup file in browser or share via device
   */
  downloadBackupFile(bundle: BackupBundle): void {
    const jsonString = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `motoq_backup_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Validate and restore database from a backup bundle
   */
  async importBackup(rawJson: string): Promise<{ success: boolean; message: string }> {
    try {
      const bundle = JSON.parse(rawJson) as BackupBundle;

      // 1. Validate structure
      if (!bundle.data || typeof bundle.data !== "object") {
        throw new Error("Format cadangan tidak valid (struktur data hilang)");
      }

      if (bundle.app !== "MotoQ_GarageVault" && !bundle.data.vehicles) {
        throw new Error("Berkas ini bukan berkas cadangan MotoQ");
      }

      // 2. Clear & import atomically
      await db.transaction(
        "rw",
        [db.vehicles, db.serviceLogs, db.serviceItems, db.documents, db.documentHistories, db.reminders],
        async () => {
          await db.vehicles.clear();
          await db.serviceLogs.clear();
          await db.serviceItems.clear();
          await db.documents.clear();
          await db.documentHistories.clear();
          await db.reminders.clear();

          if (bundle.data.vehicles?.length) await db.vehicles.bulkPut(bundle.data.vehicles);
          if (bundle.data.serviceLogs?.length) await db.serviceLogs.bulkPut(bundle.data.serviceLogs);
          if (bundle.data.serviceItems?.length) await db.serviceItems.bulkPut(bundle.data.serviceItems);
          if (bundle.data.documents?.length) await db.documents.bulkPut(bundle.data.documents);
          if (bundle.data.documentHistories?.length) await db.documentHistories.bulkPut(bundle.data.documentHistories);
          if (bundle.data.reminders?.length) await db.reminders.bulkPut(bundle.data.reminders);
        }
      );

      return { success: true, message: "Basis data berhasil dipulihkan dari cadangan" };
    } catch (err: any) {
      return { success: false, message: err.message || "Gagal mengimpor file cadangan" };
    }
  }
}

export const backupService = new BackupService();

