"use client";

import { Capacitor } from "@capacitor/core";
import { Vehicle, ServiceLog, VehicleDocument } from "@/lib/db";

interface ShareSummaryParams {
  vehicle: Vehicle;
  logs: ServiceLog[];
  docs: VehicleDocument[];
}

export function buildVehicleSummaryText({ vehicle, logs, docs }: ShareSummaryParams): string {
  const sortedLogs = [...logs].sort((a, b) => b.odometer - a.odometer).slice(0, 6);
  const lines: string[] = [
    `RINGKASAN PERAWATAN • MOTOQ`,
    `Unit: ${vehicle.name} (${vehicle.plate})`,
    `Odometer Terkini: ${(vehicle.lastOdometer || 0).toLocaleString("id-ID")} km`,
  ];

  if (vehicle.owner) lines.push(`Pemilik: ${vehicle.owner}`);
  if (vehicle.brand || vehicle.model) {
    lines.push(`Model: ${[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(" ")}`);
  }

  lines.push("");
  lines.push(`RIWAYAT SERVIS TERBARU (${logs.length} catatan):`);
  if (sortedLogs.length === 0) {
    lines.push("- Belum ada catatan servis");
  } else {
    for (const log of sortedLogs) {
      const costPart = log.cost ? ` • Rp ${log.cost.toLocaleString("id-ID")}` : "";
      lines.push(
        `- ${log.date} (${log.odometer.toLocaleString("id-ID")} km): ${log.description}${costPart}`
      );
    }
  }

  if (docs.length > 0) {
    lines.push("");
    lines.push(`DOKUMEN UNIT (${docs.length}):`);
    for (const doc of docs) {
      lines.push(`- ${doc.type}: ${doc.expirationDate || "Permanen"}`);
    }
  }

  return lines.join("\n");
}

function renderSummaryCardBlob({ vehicle, logs, docs }: ShareSummaryParams): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const sortedLogs = [...logs].sort((a, b) => b.odometer - a.odometer).slice(0, 6);
      const width = 760;
      const height = 270 + Math.max(1, sortedLogs.length) * 46 + (docs.length > 0 ? 70 + docs.length * 30 : 0);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }

      // Background
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, width, height);

      // Header Banner
      ctx.fillStyle = "#0B2F1B";
      ctx.fillRect(0, 0, width, 128);

      ctx.fillStyle = "#34D399";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("MOTOQ • RINGKASAN PERAWATAN UNIT", 36, 40);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText(vehicle.name, 36, 78);

      ctx.fillStyle = "#CBD5E1";
      ctx.font = "16px sans-serif";
      const subParts = [
        vehicle.plate,
        `${(vehicle.lastOdometer || 0).toLocaleString("id-ID")} km`,
        vehicle.owner ? `Pemilik: ${vehicle.owner}` : "",
      ].filter(Boolean);
      ctx.fillText(subParts.join("  •  "), 36, 108);

      // Service Logs Section
      let y = 172;
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`Riwayat Servis Terbaru (${logs.length})`, 36, y);
      y += 18;

      if (sortedLogs.length === 0) {
        y += 28;
        ctx.fillStyle = "#64748B";
        ctx.font = "15px sans-serif";
        ctx.fillText("Belum ada catatan servis.", 36, y);
      } else {
        for (const log of sortedLogs) {
          y += 38;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(32, y - 24, width - 64, 36);
          ctx.strokeStyle = "#E2E8F0";
          ctx.strokeRect(32, y - 24, width - 64, 36);

          ctx.fillStyle = "#0F172A";
          ctx.font = "bold 14px sans-serif";
          const title = (log.description || "Servis Rutin").slice(0, 38);
          ctx.fillText(title, 46, y - 1);

          ctx.fillStyle = "#475569";
          ctx.font = "13px sans-serif";
          const rightText = `${log.date} • ${log.odometer.toLocaleString("id-ID")} km${
            log.cost ? ` • Rp ${log.cost.toLocaleString("id-ID")}` : ""
          }`;
          const textWidth = ctx.measureText(rightText).width;
          ctx.fillText(rightText, width - 46 - textWidth, y - 1);
        }
      }

      if (docs.length > 0) {
        y += 48;
        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText(`Dokumen (${docs.length})`, 36, y);
        for (const doc of docs) {
          y += 28;
          ctx.fillStyle = "#334155";
          ctx.font = "14px sans-serif";
          ctx.fillText(`• ${doc.type}: ${doc.expirationDate || "Permanen"}`, 40, y);
        }
      }

      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}

export async function shareVehicleServiceSummary(
  params: ShareSummaryParams
): Promise<"shared" | "downloaded"> {
  const text = buildVehicleSummaryText(params);
  const blob = await renderSummaryCardBlob(params);
  const fileName = `motoq_${params.vehicle.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_histori.png`;

  const fileBridge = (
    window as unknown as {
      MotoQFileBridge?: {
        shareImage?: (fileName: string, base64Png: string, shareTitle: string) => void;
      };
    }
  ).MotoQFileBridge;

  if (blob && Capacitor.isNativePlatform() && fileBridge?.shareImage) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    fileBridge.shareImage(fileName, base64, `Ringkasan Servis ${params.vehicle.name}`);
    return "shared";
  }

  if (blob && typeof navigator !== "undefined" && navigator.share) {
    const file = new File([blob], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: `Ringkasan Servis ${params.vehicle.name}`,
        text,
        files: [file],
      });
      return "shared";
    }
    await navigator.share({
      title: `Ringkasan Servis ${params.vehicle.name}`,
      text,
    });
    return "shared";
  }

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    await navigator.clipboard.writeText(text).catch(() => {});
  }

  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return "downloaded";
}

