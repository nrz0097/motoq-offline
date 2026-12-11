"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  onConfirm,
  destructive = true,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[360px] rounded-3xl p-6 bg-white border border-slate-100">
        <DialogHeader className="space-y-1.5">
          {destructive && (
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-1">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <DialogTitle className="text-base font-bold text-slate-900">
            {title}
          </DialogTitle>
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-2xl text-xs font-bold border-slate-200"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            onClick={async () => {
              await onConfirm();
              onOpenChange(false);
            }}
            className={
              destructive
                ? "h-10 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                : "h-10 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-xs font-bold"
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

