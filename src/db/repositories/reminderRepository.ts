"use client";

import { db, generateUUID } from "../connection";
import { Reminder, CreateReminderDTO } from "@/types";

export class ReminderRepository {
  /**
   * Get all active (uncompleted) reminders
   */
  async getActive(userId?: string): Promise<Reminder[]> {
    const list = userId
      ? await db.reminders.where("user_id").equals(userId).toArray()
      : await db.reminders.toArray();

    return list
      .filter((r) => !r.is_completed)
      .sort((a, b) => {
        if (!a.target_date) return 1;
        if (!b.target_date) return -1;
        return a.target_date.localeCompare(b.target_date);
      });
  }

  /**
   * Get reminders by vehicle
   */
  async getByVehicle(vehicleId: string): Promise<Reminder[]> {
    return db.reminders
      .where("vehicle_id")
      .equals(vehicleId)
      .toArray();
  }

  /**
   * Create a new reminder
   */
  async create(dto: CreateReminderDTO, userId?: string): Promise<Reminder> {
    const now = new Date().toISOString();
    const reminder: Reminder = {
      id: generateUUID(),
      user_id: userId,
      vehicle_id: dto.vehicle_id,
      source_type: dto.source_type,
      reference_id: dto.reference_id,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      target_date: dto.target_date,
      target_odometer: dto.target_odometer,
      is_completed: false,
      created_at: now,
      updated_at: now,
    };

    await db.reminders.put(reminder);
    return reminder;
  }

  /**
   * Mark reminder as completed / active
   */
  async markCompleted(id: string, isCompleted: boolean = true): Promise<boolean> {
    const now = new Date().toISOString();
    await db.reminders.update(id, {
      is_completed: isCompleted,
      updated_at: now,
    });
    return true;
  }

  /**
   * Delete reminder
   */
  async delete(id: string): Promise<boolean> {
    await db.reminders.delete(id);
    return true;
  }
}

export const reminderRepo = new ReminderRepository();

