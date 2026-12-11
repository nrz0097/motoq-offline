import { BaseEntity } from "./common";

export type ServiceCategory = "RUTIN" | "PERBAIKAN" | "MODIFIKASI";
export type ServiceItemType = "PART" | "JASA";

export interface ServiceLog extends BaseEntity {
  vehicle_id: string; // FK to Vehicle.id
  service_date: string; // YYYY-MM-DD
  odometer_at_service: number;
  category: ServiceCategory;
  workshop_name?: string;
  total_cost: number;
  notes?: string;
  receipt_image_path?: string;
}

export interface ServiceItem extends BaseEntity {
  service_log_id: string; // FK to ServiceLog.id
  item_name: string;
  item_type: ServiceItemType;
  price: number; // >= 0
  lifespan_km?: number; // Target KM interval
  lifespan_months?: number; // Target months interval
}

export interface ServiceLogWithItems extends ServiceLog {
  items: ServiceItem[];
}

export interface CreateServiceItemDTO {
  item_name: string;
  item_type: ServiceItemType;
  price: number;
  lifespan_km?: number;
  lifespan_months?: number;
}

export interface CreateServiceLogDTO {
  id?: string; // Optional UUID for idempotency
  vehicle_id: string;
  service_date: string;
  odometer_at_service: number;
  category: ServiceCategory;
  workshop_name?: string;
  notes?: string;
  receipt_image_path?: string;
  items: CreateServiceItemDTO[];
}

