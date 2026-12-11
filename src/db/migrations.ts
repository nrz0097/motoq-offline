"use client";

import { db, generateUUID } from "./connection";
import { Vehicle, ServiceLog, VehicleDocument } from "@/types";

/**
 * Migration Manager
 * Automatically imports legacy data from DriveWiseDB (if present)
 * and migrates into the new UUID-based schema.
 */
export async function runMigrations(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const existingVehiclesCount = await db.vehicles.count();
    if (existingVehiclesCount > 0) {
      return; // Already initialized or migrated
    }

    // Check if legacy DriveWiseDB exists in indexedDB
    const databases = await indexedDB.databases?.();
    const hasLegacyDB = databases?.some((d) => d.name === "DriveWiseDB");

    if (hasLegacyDB) {
      console.log("MotoQ: Mengimpor data lama dari DriveWiseDB...");

      // Open legacy database to read
      const req = indexedDB.open("DriveWiseDB");
      req.onsuccess = async () => {
        const legacyDB = req.result;
        const now = new Date().toISOString();

        // 1. Migrate Vehicles
        if (legacyDB.objectStoreNames.contains("vehicles")) {
          const vTx = legacyDB.transaction("vehicles", "readonly");
          const vStore = vTx.objectStore("vehicles");
          const vGetAll = vStore.getAll();

          vGetAll.onsuccess = async () => {
            const oldVehicles = vGetAll.result as any[];
            const idMap = new Map<number, string>();

            for (const v of oldVehicles) {
              const newId = generateUUID();
              idMap.set(v.id, newId);

              const newVehicle: Vehicle = {
                id: newId,
                nickname: v.name || "Kendaraan",
                type: (v.type === "mobil" ? "MOBIL" : "MOTOR") as "MOTOR" | "MOBIL",
                license_plate: v.plate || "",
                current_odometer: v.lastOdometer || 0,
                photo_path: v.imageUrl || undefined,
                owner: v.owner || undefined,
                created_at: now,
                updated_at: now,
              };
              await db.vehicles.put(newVehicle);
            }

            // 2. Migrate Service Logs
            if (legacyDB.objectStoreNames.contains("serviceLogs")) {
              const sTx = legacyDB.transaction("serviceLogs", "readonly");
              const sStore = sTx.objectStore("serviceLogs");
              const sGetAll = sStore.getAll();

              sGetAll.onsuccess = async () => {
                const oldLogs = sGetAll.result as any[];
                for (const s of oldLogs) {
                  const mappedVehicleId = idMap.get(s.vehicleId) || generateUUID();
                  const newLogId = generateUUID();

                  const newLog: ServiceLog = {
                    id: newLogId,
                    vehicle_id: mappedVehicleId,
                    service_date: s.date || now.split("T")[0],
                    odometer_at_service: s.odometer || 0,
                    category: "RUTIN",
                    total_cost: s.cost || 0,
                    notes: s.description || "",
                    created_at: now,
                    updated_at: now,
                  };
                  await db.serviceLogs.put(newLog);

                  // Create initial service item for description
                  if (s.description) {
                    await db.serviceItems.put({
                      id: generateUUID(),
                      service_log_id: newLogId,
                      item_name: s.description,
                      item_type: "PART",
                      price: s.cost || 0,
                      lifespan_km: s.nextInterval || 4000,
                      created_at: now,
                      updated_at: now,
                    });
                  }
                }
              };
            }

            // 3. Migrate Documents
            if (legacyDB.objectStoreNames.contains("documents")) {
              const dTx = legacyDB.transaction("documents", "readonly");
              const dStore = dTx.objectStore("documents");
              const dGetAll = dStore.getAll();

              dGetAll.onsuccess = async () => {
                const oldDocs = dGetAll.result as any[];
                for (const d of oldDocs) {
                  const mappedVehicleId = idMap.get(d.vehicleId) || undefined;
                  const newDoc: VehicleDocument = {
                    id: generateUUID(),
                    vehicle_id: mappedVehicleId,
                    doc_type: (d.type || "LAINNYA") as any,
                    expiry_date: d.expirationDate || undefined,
                    image_path: d.photoBase64 || undefined,
                    created_at: now,
                    updated_at: now,
                  };
                  await db.documents.put(newDoc);
                }
              };
            }
          };
        }
      };
    }
  } catch (err) {
    console.error("MotoQ migration error:", err);
  }
}

