export const SCHEMA_VERSION = 1;

export const SQL_STATEMENTS = {
  createSchemaMigrations: `
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `,
  createVehicles: `
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      nickname TEXT NOT NULL,
      type TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      year INTEGER,
      license_plate TEXT NOT NULL,
      vin_number TEXT,
      engine_number TEXT,
      current_odometer INTEGER NOT NULL DEFAULT 0,
      photo_path TEXT,
      owner TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `,
  createServiceLogs: `
    CREATE TABLE IF NOT EXISTS service_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      vehicle_id TEXT NOT NULL,
      service_date TEXT NOT NULL,
      odometer_at_service INTEGER NOT NULL,
      category TEXT NOT NULL,
      workshop_name TEXT,
      total_cost REAL NOT NULL DEFAULT 0,
      notes TEXT,
      receipt_image_path TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
  `,
  createServiceItems: `
    CREATE TABLE IF NOT EXISTS service_items (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      service_log_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      item_type TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      lifespan_km INTEGER,
      lifespan_months INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (service_log_id) REFERENCES service_logs(id) ON DELETE CASCADE
    );
  `,
  createDocuments: `
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      vehicle_id TEXT,
      doc_type TEXT NOT NULL,
      doc_number TEXT,
      expiry_date TEXT,
      last_cost REAL,
      image_path TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
  `,
  createDocumentHistories: `
    CREATE TABLE IF NOT EXISTS document_histories (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      document_id TEXT NOT NULL,
      renewal_date TEXT NOT NULL,
      previous_expiry TEXT,
      cost REAL,
      archive_image_path TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
    );
  `,
  createReminders: `
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      vehicle_id TEXT,
      source_type TEXT NOT NULL,
      reference_id TEXT,
      title TEXT NOT NULL,
      description TEXT,
      target_date TEXT,
      target_odometer INTEGER,
      notification_id INTEGER,
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
  `,
  createIndices: `
    CREATE INDEX IF NOT EXISTS idx_vehicles_user ON vehicles(user_id);
    CREATE INDEX IF NOT EXISTS idx_service_logs_vehicle ON service_logs(vehicle_id);
    CREATE INDEX IF NOT EXISTS idx_service_items_log ON service_items(service_log_id);
    CREATE INDEX IF NOT EXISTS idx_documents_vehicle ON documents(vehicle_id);
    CREATE INDEX IF NOT EXISTS idx_reminders_vehicle ON reminders(vehicle_id);
  `,
};

