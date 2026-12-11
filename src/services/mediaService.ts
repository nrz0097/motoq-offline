"use client";

import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { generateUUID } from "@/db";

export class MediaService {
  private readonly MAX_SIZE_BYTES = 300 * 1024; // 300 KB as per PRD spec
  private readonly MAX_DIMENSION = 1600; // Max width/height px

  /**
   * Compresses any image (File or Data URL) to be under 300 KB
   */
  async compressImage(
    input: File | string,
    maxSizeBytes: number = this.MAX_SIZE_BYTES
  ): Promise<string> {
    const dataUrl = typeof input === "string" ? input : await this.fileToDataUrl(input);

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // 1. Calculate resized dimensions while preserving aspect ratio
        let { width, height } = img;
        if (width > this.MAX_DIMENSION || height > this.MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * this.MAX_DIMENSION) / width);
            width = this.MAX_DIMENSION;
          } else {
            width = Math.round((width * this.MAX_DIMENSION) / height);
            height = this.MAX_DIMENSION;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        // Fill with white background for transparency conversion
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // 2. Iteratively adjust JPEG quality until under maxSizeBytes
        let quality = 0.85;
        let compressed = canvas.toDataURL("image/jpeg", quality);

        while (this.getByteLength(compressed) > maxSizeBytes && quality > 0.3) {
          quality -= 0.1;
          compressed = canvas.toDataURL("image/jpeg", quality);
        }

        resolve(compressed);
      };

      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  /**
   * Take or pick a photo cross-platform
   * Native: Uses Capacitor Camera & Filesystem
   * Browser Preview: Fallback to HTML input or canvas
   */
  async capturePhoto(): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Prompt,
        });

        if (photo.dataUrl) {
          const compressed = await this.compressImage(photo.dataUrl);
          return this.saveToFilesystem(compressed);
        }
      } catch (err) {
        console.warn("Native camera cancelled or failed:", err);
      }
      return null;
    }

    // In Browser: Prompt user with file picker
    return this.pickImageFromBrowser();
  }

  /**
   * Browser file picker fallback
   */
  async pickImageFromBrowser(): Promise<string | null> {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const compressed = await this.compressImage(file);
        resolve(compressed);
      };
      input.click();
    });
  }

  /**
   * Save compressed image
   * Native: writes to Directory.Data and returns relative filename
   * Web: returns persistent data URL
   */
  async saveToFilesystem(dataUrl: string, prefix = "img"): Promise<string> {
    if (Capacitor.isNativePlatform()) {
      try {
        const fileName = `${prefix}_${Date.now()}_${generateUUID().slice(0, 8)}.jpg`;
        const base64Data = dataUrl.split(",")[1] || dataUrl;

        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Data,
        });

        return fileName;
      } catch (err) {
        console.warn("Failed saving to native filesystem, using dataUrl fallback:", err);
      }
    }

    return dataUrl;
  }

  /**
   * Resolve an image path for display in `<img />` or `<Image />`
   * Handles relative files in native Directory.Data or browser Data URLs
   */
  resolveImageUrl(path?: string): string {
    if (!path) return "";
    if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) {
      return path;
    }

    // Native file path
    if (Capacitor.isNativePlatform()) {
      return Capacitor.convertFileSrc(path);
    }

    return path;
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private getByteLength(dataUrl: string): number {
    const base64 = dataUrl.split(",")[1] || dataUrl;
    return Math.round((base64.length * 3) / 4);
  }
}

export const mediaService = new MediaService();

