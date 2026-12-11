"use client";

import { db as legacyDb } from "./db";
import { db as vaultDb, generateUUID } from "@/db";

export async function seedDummyData(force = false): Promise<boolean> {
  if (typeof window === "undefined") return false;

  try {
    const existingCount = await legacyDb.vehicles.count();
    if (existingCount > 0 && !force) {
      // Backfill missing PRD fields for existing vehicles if any
      const existing = await legacyDb.vehicles.toArray();
      for (const v of existing) {
        if (!v.vin_number || !v.brand) {
          let brand = "Honda";
          let model = "PCX 160 ABS";
          let year = 2023;
          let vin = "MH1KF5118PK123456";
          let engine = "KF51E1123456";

          if (v.name.includes("NMAX")) {
            brand = "Yamaha";
            model = "NMAX 155 Connected";
            year = 2022;
            vin = "MH3SG5610NJ234567";
            engine = "G3J4E2234567";
          } else if (v.name.includes("Avanza") || v.type === "mobil") {
            brand = "Toyota";
            model = "Avanza Veloz 1.5 Q CVT";
            year = 2022;
            vin = "MHKW5BA3NPK345678";
            engine = "2NR-VE3345678";
          }

          if (v.id) {
            await legacyDb.vehicles.update(v.id, {
              brand: v.brand || brand,
              model: v.model || model,
              year: v.year || year,
              vin_number: v.vin_number || vin,
              engine_number: v.engine_number || engine,
            });
          }
        }
      }
      return false; // Data already exists
    }

    console.log("MotoQ: Menyiapkan data dummy awal...");

    // Clear existing if force
    if (force) {
      await Promise.all([
        legacyDb.vehicles.clear(),
        legacyDb.serviceLogs.clear(),
        legacyDb.documents.clear(),
        vaultDb.vehicles.clear(),
        vaultDb.serviceLogs.clear(),
        vaultDb.serviceItems.clear(),
        vaultDb.documents.clear(),
      ]);
    }

    const now = new Date().toISOString();

    // 1. DUMMY VEHICLES
    const v1Id = await legacyDb.vehicles.add({
      name: "Honda PCX 160",
      plate: "KT 666 UY",
      owner: "Budi Santoso",
      type: "motor",
      lastOdometer: 5250,
      brand: "Honda",
      model: "PCX 160 ABS",
      year: 2023,
      vin_number: "MH1KF5118PK123456",
      engine_number: "KF51E1123456",
    });

    const v2Id = await legacyDb.vehicles.add({
      name: "Yamaha NMAX 155",
      plate: "B 4512 KLG",
      owner: "Budi Santoso",
      type: "motor",
      lastOdometer: 12420,
      brand: "Yamaha",
      model: "NMAX 155 Connected",
      year: 2022,
      vin_number: "MH3SG5610NJ234567",
      engine_number: "G3J4E2234567",
    });

    const v3Id = await legacyDb.vehicles.add({
      name: "Toyota Avanza Veloz",
      plate: "B 2891 SOK",
      owner: "Budi Santoso",
      type: "mobil",
      lastOdometer: 38150,
      brand: "Toyota",
      model: "Avanza Veloz 1.5 Q CVT",
      year: 2022,
      vin_number: "MHKW5BA3NPK345678",
      engine_number: "2NR-VE3345678",
    });

    // 2. DUMMY SERVICE LOGS
    // Honda PCX 160: Routine service (safe, 3.750 km to go)
    await legacyDb.serviceLogs.bulkAdd([
      {
        vehicleId: Number(v1Id),
        date: "2026-06-15",
        odometer: 1050,
        description: "Servis Pertama 1.000 KM & Ganti Oli Mesin",
        nextInterval: 4000,
        cost: 120000,
      },
      {
        vehicleId: Number(v1Id),
        date: "2026-10-10",
        odometer: 5000,
        description: "Ganti Oli Mesin SPX2 & Cek CVT",
        nextInterval: 4000,
        cost: 175000,
      },
      // Yamaha NMAX 155: Approaching service (Sisa 80 km -> Segera / H-1)
      {
        vehicleId: Number(v2Id),
        date: "2026-04-10",
        odometer: 8000,
        description: "Servis Rutin 8.000 KM",
        nextInterval: 4000,
        cost: 180000,
      },
      {
        vehicleId: Number(v2Id),
        date: "2026-10-05",
        odometer: 12000,
        description: "Ganti Oli Mesin & Kampas Rem Depan",
        nextInterval: 500, // Target 12.500 km, kini 12.420 km (Sisa 80 km -> Segera!)
        cost: 245000,
      },
      // Toyota Avanza: Overdue service (Lewat 150 km -> Telat!)
      {
        vehicleId: Number(v3Id),
        date: "2026-07-20",
        odometer: 35000,
        description: "Ganti Oli Mesin & Tune Up",
        nextInterval: 3000, // Target 38.000 km, kini 38.150 km (Lewat 150 km -> Telat!)
        cost: 650000,
      },
    ]);

    // 3. DUMMY DOCUMENTS (relative to Nov 16, 2026)
    await legacyDb.documents.bulkAdd([
      // Honda PCX: H-7 Pajak Tahunan (23 Nov 2026)
      {
        vehicleId: Number(v1Id),
        type: "Pajak Tahunan",
        expirationDate: "2026-11-23",
      },
      {
        vehicleId: Number(v1Id),
        type: "Asuransi",
        expirationDate: "2027-03-15",
      },
      // Yamaha NMAX: H-1 Pajak Tahunan (17 Nov 2026 - Besok!)
      {
        vehicleId: Number(v2Id),
        type: "Pajak Tahunan",
        expirationDate: "2026-11-17",
      },
      // Toyota Avanza: Telat Pajak 5 Tahunan (10 Nov 2026 - 6 hari lalu)
      {
        vehicleId: Number(v3Id),
        type: "STNK",
        expirationDate: "2026-11-10",
      },
      {
        vehicleId: Number(v3Id),
        type: "BPKB",
      },
      // Dokumen Pribadi
      {
        vehicleId: Number(v1Id),
        type: "SIM C",
        expirationDate: "2027-09-12",
      },
    ]);

    // 4. ALSO POPULATE MotoQ_VaultDB (UUID Schema)
    const uuid1 = generateUUID();
    const uuid2 = generateUUID();
    const uuid3 = generateUUID();

    await vaultDb.vehicles.bulkPut([
      {
        id: uuid1,
        nickname: "Honda PCX 160",
        type: "MOTOR",
        license_plate: "KT 666 UY",
        owner: "Budi Santoso",
        current_odometer: 5250,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuid2,
        nickname: "Yamaha NMAX 155",
        type: "MOTOR",
        license_plate: "B 4512 KLG",
        owner: "Budi Santoso",
        current_odometer: 12420,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuid3,
        nickname: "Toyota Avanza Veloz",
        type: "MOBIL",
        license_plate: "B 2891 SOK",
        owner: "Budi Santoso",
        current_odometer: 38150,
        created_at: now,
        updated_at: now,
      },
    ]);

    console.log("MotoQ: Data dummy berhasil dibuat!");
    return true;
  } catch (err) {
    console.error("Gagal membuat data dummy:", err);
    return false;
  }
}

