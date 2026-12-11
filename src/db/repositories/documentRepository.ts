"use client";

import { db, generateUUID, runTransaction } from "../connection";
import {
  VehicleDocument,
  DocumentHistory,
  CreateDocumentDTO,
  RenewDocumentDTO,
} from "@/types";

export class DocumentRepository {
  /**
   * Get all documents, optionally filtered by user_id
   */
  async getAll(userId?: string): Promise<VehicleDocument[]> {
    if (userId) {
      return db.documents
        .where("user_id")
        .equals(userId)
        .reverse()
        .sortBy("created_at");
    }
    return db.documents.toCollection().reverse().sortBy("created_at");
  }

  /**
   * Get documents belonging to a specific vehicle (or personal if vehicleId is undefined)
   */
  async getByVehicle(vehicleId: string): Promise<VehicleDocument[]> {
    return db.documents
      .where("vehicle_id")
      .equals(vehicleId)
      .reverse()
      .sortBy("created_at");
  }

  /**
   * Get a single document by UUID
   */
  async getById(id: string): Promise<VehicleDocument | undefined> {
    return db.documents.get(id);
  }

  /**
   * Create a new document
   */
  async create(dto: CreateDocumentDTO, userId?: string): Promise<VehicleDocument> {
    const now = new Date().toISOString();
    const doc: VehicleDocument = {
      id: generateUUID(),
      user_id: userId,
      vehicle_id: dto.vehicle_id,
      doc_type: dto.doc_type,
      doc_number: dto.doc_number?.trim(),
      expiry_date: dto.expiry_date,
      last_cost: dto.last_cost,
      image_path: dto.image_path,
      notes: dto.notes?.trim(),
      created_at: now,
      updated_at: now,
    };

    await db.documents.put(doc);
    return doc;
  }

  /**
   * Update document details
   */
  async update(id: string, dto: Partial<CreateDocumentDTO>): Promise<VehicleDocument | undefined> {
    const existing = await db.documents.get(id);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const updated: VehicleDocument = {
      ...existing,
      ...dto,
      updated_at: now,
    };

    await db.documents.put(updated);
    return updated;
  }

  /**
   * Atomic Document Renewal Flow (PRD FR-3.2):
   * In a single transaction:
   * 1. Archives current expiry date, photo, and cost to `document_histories`
   * 2. Updates document with new expiry date, cost, and updated photo
   */
  async renewDocument(dto: RenewDocumentDTO, userId?: string): Promise<boolean> {
    const doc = await db.documents.get(dto.document_id);
    if (!doc) throw new Error("Dokumen tidak ditemukan");

    const now = new Date().toISOString();

    return runTransaction(
      [db.documents, db.documentHistories],
      "rw",
      async () => {
        // 1. Archive previous state
        const history: DocumentHistory = {
          id: generateUUID(),
          user_id: userId,
          document_id: doc.id,
          renewal_date: dto.renewal_date || now.split("T")[0],
          previous_expiry: doc.expiry_date,
          cost: dto.cost,
          archive_image_path: doc.image_path,
          notes: dto.notes,
          created_at: now,
          updated_at: now,
        };
        await db.documentHistories.put(history);

        // 2. Update active document
        await db.documents.update(doc.id, {
          expiry_date: dto.new_expiry_date,
          last_cost: dto.cost,
          image_path: dto.new_image_path || doc.image_path,
          updated_at: now,
        });

        return true;
      }
    );
  }

  /**
   * Get past renewal history for a document
   */
  async getHistories(documentId: string): Promise<DocumentHistory[]> {
    return db.documentHistories
      .where("document_id")
      .equals(documentId)
      .reverse()
      .sortBy("renewal_date");
  }

  /**
   * Delete a document and its historical archives
   */
  async delete(id: string): Promise<boolean> {
    return runTransaction(
      [db.documents, db.documentHistories],
      "rw",
      async () => {
        await db.documentHistories.where("document_id").equals(id).delete();
        await db.documents.delete(id);
        return true;
      }
    );
  }
}

export const documentRepo = new DocumentRepository();
