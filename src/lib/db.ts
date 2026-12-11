
import Dexie, { type Table } from 'dexie';

export interface Vehicle {
  id?: number;
  name: string;
  plate: string;
  lastOdometer: number;
  lastOdometerUpdatedAt?: string; // ISO timestamp terakhir odometer diperbarui
  imageUrl?: string;
  type?: string; // 'motor' | 'mobil'
  owner?: string; // nama pemilik
  brand?: string; // Merek kendaraan
  model?: string; // Model / varian
  year?: number; // Tahun perakitan / pembuatan
  vin_number?: string; // Nomor Rangka / VIN
  engine_number?: string; // Nomor Mesin
}

export interface ServiceLog {
  id?: number;
  vehicleId: number;
  odometer: number;
  date: string;
  description: string;
  nextInterval: number; // Dipindahkan ke sini
  timeIntervalMonths?: number; // Interval waktu dalam bulan (opsional)
  cost?: number; // Biaya servis (opsional)
}

export interface VehicleDocument {
  id?: number;
  vehicleId?: number;
  scope?: 'vehicle' | 'owner';
  ownerName?: string;
  type: string;
  photoBase64?: string;
  expirationDate?: string;
  estimatedCost?: number; // Estimasi biaya perpanjangan / pajak (opsional)
}

export interface Owner {
  id?: number;
  name: string;
}

export interface FuelLog {
  id?: number;
  vehicleId: number;
  date: string;
  odometer: number;
  liters: number;
  totalCost?: number;
  fuelType?: string;
  pricePerLiter?: number;
  isFullTank?: boolean;
}

export interface FuelType {
  id?: number;
  name: string;
  pricePerLiter: number;
}

export interface ServiceCategory {
  id?: number;
  name: string;
  defaultInterval: number;
  defaultTimeIntervalMonths?: number;
}

export interface DocumentCategory {
  id?: number;
  name: string;
}

export const DEFAULT_SERVICE_CATEGORIES: Omit<ServiceCategory, 'id'>[] = [
  { name: 'Ganti Oli Mesin', defaultInterval: 4000 },
  { name: 'Oli Gardan', defaultInterval: 8000 },
  { name: 'Filter Udara', defaultInterval: 12000 },
  { name: 'Busi', defaultInterval: 12000 },
  { name: 'Kampas Rem', defaultInterval: 10000 },
  { name: 'Servis CVT', defaultInterval: 8000 },
  { name: 'Servis Rutin', defaultInterval: 4000 },
];

export const DEFAULT_DOCUMENT_CATEGORIES: Omit<DocumentCategory, 'id'>[] = [
  { name: 'STNK' },
  { name: 'Pajak Tahunan' },
  { name: 'BPKB' },
  { name: 'SIM C' },
  { name: 'Asuransi' },
];

export const DEFAULT_FUEL_TYPES: Omit<FuelType, 'id'>[] = [
  { name: 'Pertalite', pricePerLiter: 10000 },
  { name: 'Pertamax', pricePerLiter: 12950 },
  { name: 'Pertamax Turbo', pricePerLiter: 14000 },
  { name: 'Solar / Biosolar', pricePerLiter: 6800 },
  { name: 'Dexlite', pricePerLiter: 13900 },
];

export class DriveWiseDB extends Dexie {
  vehicles!: Table<Vehicle>;
  serviceLogs!: Table<ServiceLog>;
  documents!: Table<VehicleDocument>;
  serviceCategories!: Table<ServiceCategory>;
  documentCategories!: Table<DocumentCategory>;
  owners!: Table<Owner>;
  fuelLogs!: Table<FuelLog>;
  fuelTypes!: Table<FuelType>;

  constructor() {
    super('DriveWiseDB');
    this.version(2).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate'
    });
    this.version(3).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate',
      serviceCategories: '++id, name'
    });
    this.version(4).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate',
      serviceCategories: '++id, name',
      documentCategories: '++id, name'
    });
    this.version(5).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate',
      serviceCategories: '++id, name',
      documentCategories: '++id, name',
      owners: '++id, name'
    });
    this.version(6).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate',
      serviceCategories: '++id, name',
      documentCategories: '++id, name',
      owners: '++id, name',
      fuelLogs: '++id, vehicleId, date, odometer'
    });
    this.version(7).stores({
      vehicles: '++id, name, plate',
      serviceLogs: '++id, vehicleId, odometer, date',
      documents: '++id, vehicleId, type, expirationDate',
      serviceCategories: '++id, name',
      documentCategories: '++id, name',
      owners: '++id, name',
      fuelLogs: '++id, vehicleId, date, odometer',
      fuelTypes: '++id, name'
    });
  }
}

export async function ensureServiceCategories(): Promise<ServiceCategory[]> {
  const count = await db.serviceCategories.count();
  if (count === 0) {
    await db.serviceCategories.bulkAdd(DEFAULT_SERVICE_CATEGORIES as ServiceCategory[]);
  }
  return db.serviceCategories.toArray();
}

export async function ensureDocumentCategories(): Promise<DocumentCategory[]> {
  const count = await db.documentCategories.count();
  if (count === 0) {
    await db.documentCategories.bulkAdd(DEFAULT_DOCUMENT_CATEGORIES as DocumentCategory[]);
  }
  return db.documentCategories.toArray();
}

export async function ensureFuelTypes(): Promise<FuelType[]> {
  const count = await db.fuelTypes.count();
  if (count === 0) {
    await db.fuelTypes.bulkAdd(DEFAULT_FUEL_TYPES as FuelType[]);
  }
  return db.fuelTypes.toArray();
}

export async function ensureOwners(): Promise<Owner[]> {
  const [existingOwners, vehicles, docs] = await Promise.all([
    db.owners.toArray(),
    db.vehicles.toArray(),
    db.documents.toArray(),
  ]);

  const seen = new Set(existingOwners.map((o) => o.name.trim().toLowerCase()));
  const missing: Omit<Owner, 'id'>[] = [];

  for (const v of vehicles) {
    const trimmed = v.owner?.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      missing.push({ name: trimmed });
    }
  }
  for (const d of docs) {
    const trimmed = d.ownerName?.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      missing.push({ name: trimmed });
    }
  }

  if (missing.length > 0) {
    await db.owners.bulkAdd(missing as Owner[]);
  }

  return db.owners.toArray();
}

export const db = new DriveWiseDB();
