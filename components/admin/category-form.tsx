"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { useAdminToast, useAdminToastAfterNavigation } from "@/components/admin/admin-toast-provider";
import type { Category } from "@/types/database";

type CategoryActionResult = {
  success?: boolean;
  error?: string;
  field?: string;
  warning?: string;
};

export function CategoryForm({
  initialData,
  saveCategory,
}: {
  initialData: Category | null;
  saveCategory: (formData: FormData) => Promise<CategoryActionResult>;
}) {
  const router = useRouter();
  const showToast = useAdminToast();
  const showToastAfterNavigation = useAdminToastAfterNavigation();
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFieldErrors({});
    try {
      const result = await saveCategory(new FormData(event.currentTarget));
      if (result.error) {
        if (result.field) setFieldErrors({ [result.field]: result.error });
        showToast("error", result.error);
        return;
      }
      showToastAfterNavigation(
        "/admin/categories",
        result.warning ? "warning" : "success",
        result.warning || (initialData ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan."),
      );
      router.replace("/admin/categories");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Kategori belum berhasil disimpan.";
      showToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  function handleInvalid(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const message = target.validationMessage || "Periksa kembali kolom ini.";
    setFieldErrors((current) => ({ ...current, [target.name]: message }));
    showToast("error", message);
  }

  return (
    <form onSubmit={handleSubmit} onInvalidCapture={handleInvalid} className="grid gap-4 md:grid-cols-2">
      {initialData && <input type="hidden" name="id" value={initialData.id} />}
      <label className="grid content-start gap-2 text-sm font-medium">
        Nama kategori
        <Input
          name="name"
          required
          maxLength={100}
          defaultValue={initialData?.name ?? ""}
          placeholder="Contoh: Loungewear"
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name && <FieldError message={fieldErrors.name} />}
      </label>
      <label className="grid content-start gap-2 text-sm font-medium">
        Slug
        <Input
          name="slug"
          required
          maxLength={120}
          defaultValue={initialData?.slug ?? ""}
          placeholder="loungewear"
          aria-invalid={Boolean(fieldErrors.slug)}
        />
        {fieldErrors.slug && <FieldError message={fieldErrors.slug} />}
      </label>
      <label className="grid gap-2 text-sm font-medium md:col-span-2">
        Deskripsi
        <textarea
          name="description"
          maxLength={2000}
          defaultValue={initialData?.description ?? ""}
          className="min-h-24 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40"
        />
      </label>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit" disabled={busy}>
          {busy ? <LoadingIndicator label="Menyimpan..." /> : initialData ? "Simpan perubahan" : "Tambah kategori"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => router.replace("/admin/categories")}
        >
          Batal
        </Button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message: string }) {
  return <span role="alert" className="text-xs font-medium text-destructive">{message}</span>;
}