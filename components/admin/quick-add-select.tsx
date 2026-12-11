"use client";

import { useEffect, useState } from "react";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { useAdminToast } from "@/components/admin/admin-toast-provider";
import { createMasterDataAction, type MasterDataKind } from "@/lib/admin/master-data-actions";

type QuickAddSelectProps = {
  id?: string;
  name: string;
  kind: MasterDataKind;
  label: string;
  options: SearchableSelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel?: string;
};

export function QuickAddSelect({
  id,
  name,
  kind,
  label,
  options: initialOptions,
  value: initialValue = "",
  onValueChange,
  placeholder,
  searchPlaceholder,
  emptyLabel,
}: QuickAddSelectProps) {
  const showToast = useAdminToast();
  const [options, setOptions] = useState(initialOptions);
  const [value, setValue] = useState(initialValue);
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toastAfterClose, setToastAfterClose] = useState("");

  useEffect(() => {
    if (isOpen || !toastAfterClose) return;
    showToast("success", toastAfterClose);
    setToastAfterClose("");
  }, [isOpen, showToast, toastAfterClose]);

  useEffect(() => {
    if (!isOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape, true);
    return () => window.removeEventListener("keydown", closeOnEscape, true);
  }, [isOpen]);

  async function save(container: HTMLElement) {
    setBusy(true);
    setError("");
    try {
      const result = await createMasterDataAction(kind, {
        name: container.querySelector<HTMLInputElement>("input[name='name']")?.value ?? "",
        phone: container.querySelector<HTMLInputElement>("input[name='phone']")?.value ?? "",
        address: container.querySelector<HTMLInputElement>("input[name='address']")?.value ?? "",
        notes: container.querySelector<HTMLInputElement>("input[name='notes']")?.value ?? "",
      });
      if (result.error || !result.data) {
        setError(result.error ?? `Data ${label.toLocaleLowerCase()} belum berhasil disimpan.`);
        return;
      }
      setOptions((current) => [...current, { value: result.data!.id, label: result.data!.name }]);
      setValue(result.data.id);
      onValueChange?.(result.data.id);
      setToastAfterClose(`${label} berhasil ditambahkan.`);
      setIsOpen(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : `Data ${label.toLocaleLowerCase()} belum berhasil disimpan.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SearchableSelect
        id={id}
        name={name}
        ariaLabel={label}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        value={value}
        onValueChange={(nextValue) => {
          setValue(nextValue);
          onValueChange?.(nextValue);
        }}
        options={[
          ...(emptyLabel ? [{ value: "", label: emptyLabel }] : []),
          ...options,
        ]}
        addNewLabel={`Tambah ${label} Baru`}
        onAddNew={() => {
          setError("");
          setIsOpen(true);
        }}
      />
      {isOpen && (
        <div
          className="fixed inset-0 z-[85] grid place-items-center bg-brand-navy/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`quick-add-${kind}-title`}
            className="w-full max-w-lg rounded-xl border border-brand-soft-blue/70 bg-background p-5 shadow-2xl sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={`quick-add-${kind}-title`} className="text-xl font-semibold text-brand-navy">
              Tambah {label.toLocaleLowerCase()} baru
            </h2>
            <div
              className="mt-5 grid gap-4"
              role="form"
              onKeyDown={(event) => {
                if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
                  event.preventDefault();
                  void save(event.currentTarget);
                }
              }}
            >
              <label className="grid gap-2 text-sm font-medium">
                Nama
                <Input name="name" required maxLength={200} autoFocus />
              </label>
              {kind !== "category" && (
                <>
                  <label className="grid gap-2 text-sm font-medium">
                    Nomor telepon (opsional)
                    <Input name="phone" maxLength={40} />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    Alamat (opsional)
                    <Input name="address" maxLength={500} />
                  </label>
                </>
              )}
              {kind !== "category" && (
                <label className="grid gap-2 text-sm font-medium">
                  Catatan (opsional)
                  <Input name="notes" maxLength={1000} />
                </label>
              )}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={busy} onClick={() => setIsOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  disabled={busy}
                  onClick={(event) => {
                    const container = event.currentTarget.closest("[role='form']");
                    if (!(container instanceof HTMLDivElement)) return;
                    const form = document.createElement("form");
                    container.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
                      const hidden = document.createElement("input");
                      hidden.name = input.name;
                      hidden.value = input.value;
                      form.append(hidden);
                    });
                    void save(form);
                  }}
                >
                  {busy ? <LoadingIndicator label="Menyimpan..." /> : "Simpan"}
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
