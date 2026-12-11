"use client";

import { useState, useEffect } from "react";
import { db, Owner, ensureOwners } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Check, Plus, Edit3, Trash2, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface OwnerPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedOwner: string;
  onSelectOwner: (ownerName: string) => void;
  allowClear?: boolean;
}

export function OwnerPickerSheet({
  open,
  onOpenChange,
  selectedOwner,
  onSelectOwner,
  allowClear = false,
}: OwnerPickerSheetProps) {
  const { toast } = useToast();
  const [owners, setOwners] = useState<Owner[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [nameInput, setNameInput] = useState("");

  const loadOwners = async () => {
    const list = await ensureOwners();
    setOwners(list);
  };

  useEffect(() => {
    if (open) {
      setIsFormOpen(false);
      loadOwners();
    }
  }, [open]);

  const openAddForm = () => {
    setEditingOwner(null);
    setNameInput("");
    setIsFormOpen(true);
  };

  const openEditForm = (owner: Owner, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingOwner(owner);
    setNameInput(owner.name);
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    if (editingOwner?.id) {
      const oldName = editingOwner.name;
      await db.owners.update(editingOwner.id, { name: trimmed });

      // Sinkronkan nama pemilik yang diedit ke unit & dokumen terkait
      if (oldName !== trimmed) {
        const [allVehicles, allDocs] = await Promise.all([
          db.vehicles.toArray(),
          db.documents.toArray(),
        ]);
        for (const v of allVehicles) {
          if (v.id && v.owner === oldName) {
            await db.vehicles.update(v.id, { owner: trimmed });
          }
        }
        for (const d of allDocs) {
          if (d.id && d.ownerName === oldName) {
            await db.documents.update(d.id, { ownerName: trimmed });
          }
        }
        if (selectedOwner === oldName) {
          onSelectOwner(trimmed);
        }
      }
      toast({ title: "Nama pemilik diperbarui" });
    } else {
      const duplicate = owners.find(
        (o) => o.name.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        onSelectOwner(duplicate.name);
        setIsFormOpen(false);
        onOpenChange(false);
        return;
      }
      await db.owners.add({ name: trimmed });
      onSelectOwner(trimmed);
      toast({ title: "Nama pemilik ditambahkan" });
    }

    setIsFormOpen(false);
    await loadOwners();
  };

  const handleDelete = async (owner: Owner, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!owner.id) return;
    await db.owners.delete(owner.id);
    if (selectedOwner === owner.name) {
      onSelectOwner("");
    }
    toast({ title: "Nama pemilik dihapus" });
    await loadOwners();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-[480px] rounded-t-3xl px-5 pt-3 pb-6 bg-white border-t border-slate-100 data-[state=open]:duration-200 data-[state=closed]:duration-150"
      >
        <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

        <SheetHeader className="text-left pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between pr-6">
            <SheetTitle className="text-sm font-bold text-slate-900">
              {isFormOpen
                ? editingOwner
                  ? "Edit Nama Pemilik"
                  : "Tambah Pemilik Baru"
                : "Pilih Pemilik"}
            </SheetTitle>
            {!isFormOpen && (
              <button
                type="button"
                onClick={openAddForm}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            )}
          </div>
        </SheetHeader>

        {isFormOpen ? (
          <form onSubmit={handleSave} className="pt-4 space-y-3">
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="rounded-2xl h-11 text-xs font-semibold border-slate-200"
              autoFocus
              required
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                className="flex-1 h-10 rounded-xl text-xs font-bold border-slate-200"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="flex-1 h-10 rounded-xl text-xs font-bold bg-[#0B2F1B] hover:bg-[#072012] text-white"
              >
                Simpan
              </Button>
            </div>
          </form>
        ) : (
          <div className="pt-3 space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
            {allowClear && selectedOwner && (
              <button
                type="button"
                onClick={() => {
                  onSelectOwner("");
                  onOpenChange(false);
                }}
                className="w-full p-2.5 rounded-2xl border border-dashed border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors text-center mb-1"
              >
                Kosongkan Pemilik
              </button>
            )}

            {owners.map((owner) => {
              const isSelected = selectedOwner === owner.name;
              return (
                <div
                  key={owner.id}
                  onClick={() => {
                    onSelectOwner(owner.name);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "w-full p-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150",
                    isSelected
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-white border-slate-100 hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                        isSelected
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      <User className="w-4 h-4 stroke-[2px]" />
                    </div>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {owner.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSelected && <Check className="w-4 h-4 text-emerald-600 mr-1" />}
                    <button
                      type="button"
                      onClick={(e) => openEditForm(owner, e)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      aria-label="Edit pemilik"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(owner, e)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      aria-label="Hapus pemilik"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {owners.length === 0 && (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-slate-400 font-medium">
                  Belum ada data pemilik tersimpan.
                </p>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#0B2F1B] text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tambah Pemilik</span>
                </button>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

