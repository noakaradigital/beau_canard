"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { useAdminToast } from "@/components/admin/admin-toast-provider";

type DeleteResult = { success?: boolean; warning?: string; error?: string };

export function DeleteActionButton({
  id,
  label = "Hapus",
  confirmMessage,
  action,
}: {
  id: string;
  label?: string;
  confirmMessage: string;
  action: (id: string) => Promise<DeleteResult>;
}) {
  const router = useRouter();
  const showToast = useAdminToast();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm(confirmMessage)) return;
    setBusy(true);
    try {
      const result = await action(id);
      if (result.error) {
        showToast("error", result.error);
      } else {
        showToast(result.warning ? "warning" : "success", result.warning || "Berhasil dihapus.");
        router.refresh();
      }
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Data belum berhasil dihapus.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={handleDelete}>
      {busy ? <LoadingIndicator label="Menghapus..." /> : label}
    </Button>
  );
}
