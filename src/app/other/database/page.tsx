"use client";

import { useState, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import {
  MotoQBackupPayload,
  exportAllLocalData,
  restoreAllLocalData,
  clearAllLocalData,
} from "@/lib/cloudSync";
import { BottomNav } from "@/components/bottom-nav";
import { StickyHeader } from "@/components/sticky-header";
import { BackButton } from "@/components/back-button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Download, Upload, Trash2, AlertTriangle } from "lucide-react";

export default function DatabaseManagementPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // In-app themed dialogs (no browser confirm/alert)
  const [pendingRestore, setPendingRestore] = useState<Partial<MotoQBackupPayload> | null>(null);
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleExport = async () => {
    try {
      const data = await exportAllLocalData();
      const fileName = `motoq_backup_${new Date().toISOString().split("T")[0]}.json`;
      const jsonString = JSON.stringify(data, null, 2);

      const fileBridge = (
        window as unknown as {
          MotoQFileBridge?: { saveBackup: (name: string, content: string) => void };
          __onMotoQBackupResult?: (ok: boolean, err: string) => void;
        }
      );

      if (Capacitor.isNativePlatform() && fileBridge.MotoQFileBridge) {
        fileBridge.__onMotoQBackupResult = (ok: boolean, err: string) => {
          delete fileBridge.__onMotoQBackupResult;
          if (ok) {
            toast({ title: "Seluruh data & pengaturan berhasil di-backup" });
          } else if (err !== "cancelled") {
            toast({ variant: "destructive", title: "Backup data gagal", description: err });
          }
        };
        fileBridge.MotoQFileBridge.saveBackup(fileName, jsonString);
        return;
      }

      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: "Seluruh data & pengaturan berhasil di-backup" });
    } catch {
      toast({ variant: "destructive", title: "Backup data gagal" });
    }
  };

  const parseAndPromptRestore = (text: string) => {
    try {
      const parsed = JSON.parse(text) as Partial<MotoQBackupPayload>;

      if (!Array.isArray(parsed.vehicles) || !Array.isArray(parsed.serviceLogs) || !Array.isArray(parsed.documents)) {
        throw new Error("Format cadangan tidak valid");
      }

      setPendingRestore(parsed);
      setIsRestoreDialogOpen(true);
    } catch {
      toast({
        variant: "destructive",
        title: "File cadangan tidak valid",
        description: "Pastikan Anda memilih berkas .json hasil backup MotoQ.",
      });
    }
  };

  const handleOpenRestorePicker = () => {
    const fileBridge = (
      window as unknown as {
        MotoQFileBridge?: { openBackup: () => void };
        __onMotoQRestoreFile?: (content: string | null, err: string) => void;
      }
    );

    if (Capacitor.isNativePlatform() && fileBridge.MotoQFileBridge) {
      fileBridge.__onMotoQRestoreFile = (content: string | null, err: string) => {
        delete fileBridge.__onMotoQRestoreFile;
        if (content) {
          parseAndPromptRestore(content);
        } else if (err && err !== "cancelled") {
          toast({ variant: "destructive", title: "Gagal membaca file cadangan", description: err });
        }
      };
      fileBridge.MotoQFileBridge.openBackup();
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      parseAndPromptRestore(text);
    } catch {
      toast({
        variant: "destructive",
        title: "File cadangan tidak valid",
        description: "Pastikan Anda memilih berkas .json hasil backup MotoQ.",
      });
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    try {
      setIsProcessing(true);
      await restoreAllLocalData(pendingRestore);
      localStorage.setItem("motoq_skip_seed", "true");
      setIsRestoreDialogOpen(false);
      setPendingRestore(null);
      toast({ title: "Seluruh data berhasil dipulihkan" });
      setTimeout(() => window.location.reload(), 900);
    } catch {
      toast({ variant: "destructive", title: "Gagal memulihkan data" });
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmClearDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toLowerCase() !== "hapus") return;

    try {
      setIsProcessing(true);
      localStorage.setItem("motoq_skip_seed", "true");
      await clearAllLocalData();
      setIsDeleteDialogOpen(false);
      setDeleteConfirmText("");
      toast({ title: "Seluruh data berhasil dihapus" });
      setTimeout(() => window.location.reload(), 900);
    } catch {
      toast({ variant: "destructive", title: "Gagal menghapus data" });
    } finally {
      setIsProcessing(false);
    }
  };

  const isDeleteReady = deleteConfirmText.trim().toLowerCase() === "hapus";

  return (
    <div className="relative min-h-screen bg-[#FDFDFD] text-slate-900 px-5 pb-28 space-y-4 page-transition overflow-x-clip">
      <PageWaveBackground />

      <StickyHeader className="flex items-center gap-3">
        <BackButton fallbackHref="/other" label="Kembali ke menu lainnya" />
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Manajemen Database</h1>
          <p className="text-[11px] font-medium text-slate-400">Backup, restore & hapus data</p>
        </div>
      </StickyHeader>

      {/* Backup & Restore Group */}
      <section className="relative z-10 space-y-2">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Cadangan & Pemulihan
        </h2>
        <div className="bg-white border border-slate-100 rounded-3xl divide-y divide-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
          <button
            type="button"
            onClick={handleExport}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
          >
            <div className="space-y-0.5 pr-3">
              <h3 className="text-xs font-bold text-slate-900">Backup Semua Data</h3>
              <p className="text-[11px] text-slate-400">
                Unit, servis, dokumen, kategori & pengaturan ke .json
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 stroke-[2.2px]" />
            </div>
          </button>

          <button
            type="button"
            onClick={handleOpenRestorePicker}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
          >
            <div className="space-y-0.5 pr-3">
              <h3 className="text-xs font-bold text-slate-900">Restore Semua Data</h3>
              <p className="text-[11px] text-slate-400">
                Pulihkan seluruh data & pengaturan dari berkas .json
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4 stroke-[2.2px]" />
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain,*/*"
            aria-label="Restore data dari json"
            className="hidden"
            onChange={handleFileSelected}
          />
        </div>
      </section>

      {/* Reset Data */}
      <section className="relative z-10 space-y-2">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Pengelolaan Data
        </h2>
        <div className="bg-white border border-slate-100 rounded-3xl divide-y divide-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText("");
              setIsDeleteDialogOpen(true);
            }}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-rose-50/40 transition-colors"
          >
            <div className="space-y-0.5 pr-3">
              <h3 className="text-xs font-bold text-rose-600">Hapus Semua Data</h3>
              <p className="text-[11px] text-slate-400">
                Hapus permanen unit, riwayat servis, dokumen & kategori
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4 stroke-[2.2px]" />
            </div>
          </button>
        </div>
      </section>

      {/* Dialog Konfirmasi Restore Data (Tema Aplikasi) */}
      <Dialog open={isRestoreDialogOpen} onOpenChange={setIsRestoreDialogOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white border border-slate-100">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-base font-bold text-slate-900">
              Pulihkan Cadangan Data?
            </DialogTitle>
            <p className="text-xs text-slate-500 leading-relaxed">
              Seluruh data saat ini akan digantikan oleh berkas cadangan:
            </p>
          </DialogHeader>

          {pendingRestore && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1 text-slate-700">
              <p>
                • <span className="font-bold">{pendingRestore.vehicles?.length || 0}</span> unit kendaraan
              </p>
              <p>
                • <span className="font-bold">{pendingRestore.serviceLogs?.length || 0}</span> catatan servis
              </p>
              <p>
                • <span className="font-bold">{pendingRestore.fuelLogs?.length || 0}</span> catatan BBM
              </p>
              <p>
                • <span className="font-bold">{pendingRestore.documents?.length || 0}</span> dokumen tersimpan
              </p>
              <p>
                • <span className="font-bold">{pendingRestore.owners?.length || 0}</span> pemilik &{" "}
                <span className="font-bold">{pendingRestore.fuelTypes?.length || 0}</span> tipe BBM
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isProcessing}
              onClick={() => {
                setIsRestoreDialogOpen(false);
                setPendingRestore(null);
              }}
              className="h-10 rounded-2xl text-xs font-bold border-slate-200"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isProcessing}
              onClick={confirmRestore}
              className="h-10 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-xs font-bold"
            >
              Pulihkan
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Semua Data (Ketik "hapus") */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white border border-slate-100">
          <DialogHeader className="space-y-1.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-1">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Hapus Semua Data?
            </DialogTitle>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tindakan ini akan menghapus permanen seluruh data unit, riwayat servis, dokumen, dan kategori.
            </p>
          </DialogHeader>

          <form onSubmit={confirmClearDatabase} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="confirm-delete-input" className="text-xs font-bold text-slate-700">
                Ketik <span className="text-rose-600 font-mono">hapus</span> untuk melanjutkan
              </Label>
              <Input
                id="confirm-delete-input"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Ketik hapus di sini"
                className="h-11 rounded-2xl text-xs font-semibold border-slate-200"
                autoComplete="off"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isProcessing}
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setDeleteConfirmText("");
                }}
                className="h-10 rounded-2xl text-xs font-bold border-slate-200"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={!isDeleteReady || isProcessing}
                className="h-10 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40"
              >
                Hapus Permanen
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <BottomNav activeTab="other" />
    </div>
  );
}
