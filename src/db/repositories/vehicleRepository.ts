"use client";

import { db, generateUUID, runTransaction } from "../connection";
import { Vehicle, CreateVehicleDTO, UpdateVehicleDTO } from "@/types";

export class VehicleRepository {
  /**
   * Get all vehicles, optionally filtered by user_id for multi-user
   */
  async getAll(userId?: string): Promise<Vehicle[]> {
    if (userId) {
      return db.vehicles
        .where("user_id")
        .equals(userId)
        .reverse()
        .sortBy("created_at");
    }
    return db.vehicles.toCollection().reverse().sortBy("created_at");
  }

  /**
   * Get a single vehicle by its UUID
   */
  async getById(id: string): Promise<Vehicle | undefined> {
    return db.vehicles.get(id);
  }

  /**
   * Create a new vehicle with UUID
   */
  async create(dto: CreateVehicleDTO, userId?: string): Promise<Vehicle> {
    const now = new Date().toISOString();
    const vehicle: Vehicle = {
      id: generateUUID(),
      user_id: userId,
      nickname: dto.nickname.trim(),
      type: dto.type,
      brand: dto.brand?.trim(),
      model: dto.model?.trim(),
      year: dto.year,
      license_plate: dto.license_plate.trim().toUpperCase(),
      vin_number: dto.vin_number?.trim().toUpperCase(),
      engine_number: dto.engine_number?.trim().toUpperCase(),
      current_odometer: Math.max(0, dto.current_odometer || 0),
      photo_path: dto.photo_path,
      owner: dto.owner?.trim(),
      created_at: now,
      updated_at: now,
    };

    await db.vehicles.put(vehicle);
    return vehicle;
  }

  /**
   * Update an existing vehicle
   */
  async update(id: string, dto: UpdateVehicleDTO): Promise<Vehicle | undefined> {
    const existing = await db.vehicles.get(id);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const updated: Vehicle = {
      ...existing,
      ...dto,
      license_plate: dto.license_plate ? dto.license_plate.trim().toUpperCase() : existing.license_plate,
      current_odometer: dto.current_odometer !== undefined ? Math.max(0, dto.current_odometer) : existing.current_odometer,
      updated_at: now,
    };

    await db.vehicles.put(updated);
    return updated;
  }

  /**
   * Fast odometer update from Dashboard with strict validation
   */
  async updateOdometer(id: string, newOdometer: number): Promise<boolean> {
    const vehicle = await db.vehicles.get(id);
    if (!vehicle) return false;

    if (isNaN(newOdometer) || newOdometer < 0) {
      throw new Error("Odometer tidak boleh bernilai negatif");
    }

    const now = new Date().toISOString();
    await db.vehicles.update(id, {
      current_odometer: newOdometer,
      updated_at: now,
    });
    return true;
  }

  /**
   * Atomic cascade delete: deletes vehicle, service logs, items, documents, and reminders
   */
  async delete(id: string): Promise<boolean> {
    return runTransaction(
      [db.vehicles, db.serviceLogs, db.serviceItems, db.documents, db.documentHistories, db.reminders],
      "rw",
      async () => {
        // 1. Delete reminders
        await db.reminders.where("vehicle_id").equals(id).delete();

        // 2. Delete documents & document histories
        const docs = await db.documents.where("vehicle_id").equals(id).toArray();
        for (const doc of docs) {
          await db.documentHistories.where("document_id").equals(doc.id).delete();
        }
        await db.documents.where("vehicle_id").equals(id).delete();

        // 3. Delete service logs & items
        const logs = await db.serviceLogs.where("vehicle_id").equals(id).toArray();
        for (const log of logs) {
          await db.serviceItems.where("service_log_id").equals(log.id).delete();
        }
        await db.serviceLogs.where("vehicle_id").equals(id).delete();

        // 4. Delete vehicle
        await db.vehicles.delete(id);
        return true;
      }
    );
  }
}

export const vehicleRepo = new VehicleRepository();

