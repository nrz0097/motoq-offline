import { BaseEntity } from "./common";

export type ReminderSourceType = "SERVICE" | "DOCUMENT" | "CUSTOM";
export type ReminderStatus = "GREEN" | "YELLOW" | "RED";

export interface Reminder extends BaseEntity {
  vehicle_id?: string; // FK to Vehicle.id
  source_type: ReminderSourceType;
  reference_id?: string; // FK to service_items or documents
  title: string;
  description?: string;
  target_date?: string; // YYYY-MM-DD
  target_odometer?: number; // KM
  notification_id?: number;
  is_completed: boolean;
}

export interface CreateReminderDTO {
  vehicle_id?: string;
  source_type: ReminderSourceType;
  reference_id?: string;
  title: string;
  description?: string;
  target_date?: string;
  target_odometer?: number;
}

