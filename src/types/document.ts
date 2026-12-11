import { BaseEntity } from "./common";

export type DocumentType =
  | "PAJAK_1_TAHUN"
  | "STNK_5_TAHUN"
  | "BPKB"
  | "SIM_A"
  | "SIM_C"
  | "ASURANSI"
  | "LAINNYA";

export interface VehicleDocument extends BaseEntity {
  vehicle_id?: string; // FK to Vehicle.id (nullable for personal SIM)
  doc_type: DocumentType;
  doc_number?: string;
  expiry_date?: string; // YYYY-MM-DD
  last_cost?: number;
  image_path?: string;
  notes?: string;
}

export interface DocumentHistory extends BaseEntity {
  document_id: string; // FK to VehicleDocument.id
  renewal_date: string; // YYYY-MM-DD
  previous_expiry?: string;
  cost?: number;
  archive_image_path?: string;
  notes?: string;
}

export interface CreateDocumentDTO {
  vehicle_id?: string;
  doc_type: DocumentType;
  doc_number?: string;
  expiry_date?: string;
  last_cost?: number;
  image_path?: string;
  notes?: string;
}

export interface RenewDocumentDTO {
  document_id: string;
  renewal_date: string;
  new_expiry_date: string;
  cost?: number;
  new_image_path?: string;
  notes?: string;
}

