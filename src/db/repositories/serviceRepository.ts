"use client";

import { db, generateUUID, runTransaction } from "../connection";
import {
  ServiceLog,
  ServiceItem,
  ServiceLogWithItems,
  CreateServiceLogDTO,
} from "@/types";

export class ServiceRepository {
  /**
   * Get all service logs for a vehicle, sorted newest first
   */
  async getLogsByVehicle(vehicleId: string): Promise<ServiceLog[]> {
    return db.serviceLogs
      .where("vehicle_id")
      .equals(vehicleId)
      .reverse()
      .sortBy("service_date");
  }

  /**
   * Get all service logs across all vehicles, optionally filtered by user_id
   */
  async getAll(userId?: string): Promise<ServiceLog[]> {
    if (userId) {
      return db.serviceLogs
        .where("user_id")
        .equals(userId)
        .reverse()
        .sortBy("service_date");
    }
    return db.serviceLogs.toCollection().reverse().sortBy("service_date");
  }

  /**
   * Get a single service log along with all its itemized parts & services
   */
  async getLogWithItems(logId: string): Promise<ServiceLogWithItems | undefined> {
    const log = await db.serviceLogs.get(logId);
    if (!log) return undefined;

    const items = await db.serviceItems
      .where("service_log_id")
      .equals(logId)
      .toArray();

    return { ...log, items };
  }

  /**
   * Atomic & Idempotent Service Log Creation:
   * 1. Creates service_log header
   * 2. Inserts all itemized service_items
   * 3. Accumulates total_cost from items
   * 4. Updates vehicle current_odometer if higher
   */
  async createLogWithItems(
    dto: CreateServiceLogDTO,
    userId?: string
  ): Promise<ServiceLogWithItems> {
    const logId = dto.id || generateUUID();

    // Idempotency check: if transaction ID already exists, return existing
    const existing = await db.serviceLogs.get(logId);
    if (existing) {
      const items = await db.serviceItems.where("service_log_id").equals(logId).toArray();
      return { ...existing, items };
    }

    const now = new Date().toISOString();

    // Calculate total cost from items (price >= 0)
    const itemsTotal = dto.items.reduce((sum, item) => sum + Math.max(0, item.price || 0), 0);

    return runTransaction(
      [db.serviceLogs, db.serviceItems, db.vehicles],
      "rw",
      async () => {
        // 1. Create header
        const serviceLog: ServiceLog = {
          id: logId,
          user_id: userId,
          vehicle_id: dto.vehicle_id,
          service_date: dto.service_date,
          odometer_at_service: Math.max(0, dto.odometer_at_service || 0),
          category: dto.category,
          workshop_name: dto.workshop_name?.trim(),
          total_cost: itemsTotal,
          notes: dto.notes?.trim(),
          receipt_image_path: dto.receipt_image_path,
          created_at: now,
          updated_at: now,
        };

        await db.serviceLogs.put(serviceLog);

        // 2. Insert items
        const createdItems: ServiceItem[] = [];
        for (const itemDto of dto.items) {
          const item: ServiceItem = {
            id: generateUUID(),
            user_id: userId,
            service_log_id: logId,
            item_name: itemDto.item_name.trim(),
            item_type: itemDto.item_type,
            price: Math.max(0, itemDto.price || 0),
            lifespan_km: itemDto.lifespan_km,
            lifespan_months: itemDto.lifespan_months,
            created_at: now,
            updated_at: now,
          };
          await db.serviceItems.put(item);
          createdItems.push(item);
        }

        // 3. Update vehicle odometer if service odometer is higher
        const vehicle = await db.vehicles.get(dto.vehicle_id);
        if (vehicle && dto.odometer_at_service > vehicle.current_odometer) {
          await db.vehicles.update(dto.vehicle_id, {
            current_odometer: dto.odometer_at_service,
            updated_at: now,
          });
        }

        return { ...serviceLog, items: createdItems };
      }
    );
  }

  /**
   * Delete a service log and all its items
   */
  async deleteLog(logId: string): Promise<boolean> {
    return runTransaction(
      [db.serviceLogs, db.serviceItems],
      "rw",
      async () => {
        await db.serviceItems.where("service_log_id").equals(logId).delete();
        await db.serviceLogs.delete(logId);
        return true;
      }
    );
  }
}

export const serviceRepo = new ServiceRepository();

