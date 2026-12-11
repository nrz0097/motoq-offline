import { BaseEntity } from "./common";

export type VehicleType = "MOTOR" | "MOBIL";

export interface Vehicle extends BaseEntity {
  nickname: string;
  type: VehicleType;
  brand?: string;
  model?: string;
  year?: number;
  license_plate: string;
  vin_number?: string; // Nomor Rangka
  engine_number?: string; // Nomor Mesin
  current_odometer: number;
  photo_path?: string; // Relative path or Data URL
  owner?: string;
}

export interface CreateVehicleDTO {
  nickname: string;
  type: VehicleType;
  brand?: string;
  model?: string;
  year?: number;
  license_plate: string;
  vin_number?: string;
  engine_number?: string;
  current_odometer: number;
  photo_path?: string;
  owner?: string;
}

export type UpdateVehicleDTO = Partial<CreateVehicleDTO>;

