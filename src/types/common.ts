export interface BaseEntity {
  id: string; // UUID v4
  user_id?: string; // Firebase Auth UID for multi-user
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

