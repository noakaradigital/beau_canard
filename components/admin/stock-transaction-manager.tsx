"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QuickAddSelect } from "@/components/admin/quick-add-select";
import { useAdminToast } from "@/components/admin/admin-toast-provider";
import {
  createStockTransactionAction,
  deleteStockTransactionAction,
  updateStockTransactionAction,
} from "@/lib/admin/stock-actions";

type SelectOption = { id: string; name: string };
type VariantOption = {
  id: string;
  color_name: string;
  size: string;
  stock: number;
  price: number | null;
  product: { name: string; base_price: number | null } | { name: string; base_price: number | null }[] | null;
};
type TransactionRow = {
  id: string;
  reference_no: string;
  type: "inbound" | "outbound" | "adjustment";
  transaction_date: string;
  supplier_id: string | null;
  customer_id: string | null;
  party_name: string | null;
  notes: string | null;
  supplier: { name: string } | { name: string }[] | null;
  customer: { name: string } | { name: string }[] | null;
  items: {
    id: string;
    variant_id: string;
    qty: number;
    unit_price: number | null;
    variant: {
      color_name: string;
      size: string;
      product: { name: string } | { name: string }[] | null;
    } | {
      color_name: string;
      size: string;
      product: { name: string } | { name: string }[] | null;
    }[] | null;
  }[];
};
type DraftItem = { variantId: string; qty: string; unitPrice: string };

function relatedName(value: { name: string } | { name: string }[] | null) {
  return Array.isArray(value) ? value[0]?.name : value?.name;
}

function itemLabel(variant: VariantOption) {
  const product = relatedName(variant.product) ?? "Produk";
  return `${product} - ${variant.color_name} - ${variant.size} (Stok saat ini: ${variant.stock})`;
}

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function referenceFor(type: "inbound" | "outbound", date: string) {
  const prefix = type === "inbound" ? "IN" : "OUT";
  const compactDate = date.replaceAll("-", "");
  const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefix}-${compactDate}-${suffix}`;
}

export function StockTransactionManager({
  variants,
  suppliers,
  customers,
  transactions,
  forcedType,
  initialVariantId = "",
}: {
  variants: VariantOption[];
  suppliers: SelectOption[];
  customers: SelectOption[];
  transactions: TransactionRow[];
  forcedType: "inbound" | "outbound";
  initialVariantId?: string;
}) {
  const router = useRouter();
  const showToast = useAdminToast();
  const type = forcedType;
  function defaultUnitPrice(variantId: string) {
    if (type !== "outbound") return "";
    const variant = variants.find((item) => item.id === variantId);
    const price = variant?.price ?? (Array.isArray(variant?.product) ? variant.product[0]?.base_price : variant?.product?.base_price);
    return price === null || price === undefined ? "" : String(price);
  }
  const [date, setDate] = useState(todayString);
  const [referenceNo, setReferenceNo] = useState(() => referenceFor(forcedType, todayString()));
  const [items, setItems] = useState<DraftItem[]>(() => [{
    variantId: initialVariantId,
    qty: "1",
    unitPrice: defaultUnitPrice(initialVariantId),
  }]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(Boolean(initialVariantId));
  const [editingTransaction, setEditingTransaction] = useState<TransactionRow | null>(null);
  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(null);
  const [toastAfterClose, setToastAfterClose] = useState<string | null>(null);
  const [partyName, setPartyName] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (formOpen || !toastAfterClose) return;
    showToast("success", toastAfterClose);
    setToastAfterClose(null);
  }, [formOpen, showToast, toastAfterClose]);

  useEffect(() => {
    if (!formOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (document.querySelector('[role="combobox"][aria-expanded="true"]')) return;
      event.preventDefault();
      event.stopPropagation();
      setFormOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [formOpen]);

  const visibleTransactions = useMemo(() => transactions.filter((transaction) => {
    const party = relatedName(transaction.supplier) ?? relatedName(transaction.customer) ?? transaction.party_name ?? "";
    const matchesText = `${transaction.reference_no} ${party}`.toLocaleLowerCase().includes(search.toLocaleLowerCase());
    return matchesText && transaction.type === forcedType;
  }), [forcedType, search, transactions]);

  function changeDate(nextDate: string) {
    setDate(nextDate);
    setReferenceNo(referenceFor(forcedType, nextDate));
  }

  function openNewTransaction() {
    const today = todayString();
    setEditingTransaction(null);
    setDate(today);
    setReferenceNo(referenceFor(forcedType, today));
    setItems([{ variantId: initialVariantId, qty: "1", unitPrice: defaultUnitPrice(initialVariantId) }]);
    setPartyName("");
    setNotes("");
    setFormOpen(true);
  }

  function openEditTransaction(transaction: TransactionRow) {
    setEditingTransaction(transaction);
    setDate(transaction.transaction_date.slice(0, 10));
    setReferenceNo(transaction.reference_no);
    setItems(transaction.items.map((item) => ({
      variantId: item.variant_id,
      qty: String(item.qty),
      unitPrice: item.unit_price === null ? "" : String(item.unit_price),
    })));
    setPartyName(transaction.party_name ?? "");
    setNotes(transaction.notes ?? "");
    setFormOpen(true);
  }

  function updateItem(index: number, changes: Partial<DraftItem>) {
    setItems((current) => current.map((item, currentIndex) => {
      if (currentIndex !== index) return item;
      const updatedItem = { ...item, ...changes };
      if (changes.variantId && changes.variantId !== item.variantId) {
        updatedItem.unitPrice = defaultUnitPrice(changes.variantId);
      }
      return updatedItem;
    }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const selectedItems = items.map((item) => ({
      variant_id: item.variantId,
      qty: Number(item.qty),
      unit_price: item.unitPrice.trim() ? Number(item.unitPrice) : null,
    }));
    const totalByVariant = new Map<string, number>();
    for (const item of selectedItems) totalByVariant.set(item.variant_id, (totalByVariant.get(item.variant_id) ?? 0) + item.qty);
    if (selectedItems.some((item) => !item.variant_id || !Number.isSafeInteger(item.qty) || item.qty < 1)) {
      showToast("error", "Pilih varian dan isi qty minimal satu untuk setiap item.");
      return;
    }
    if (type === "outbound") {
      const oldQtyByVariant = new Map<string, number>();
      for (const item of editingTransaction?.items ?? []) {
        oldQtyByVariant.set(item.variant_id, (oldQtyByVariant.get(item.variant_id) ?? 0) + item.qty);
      }
      const shortItem = [...totalByVariant.entries()].find(([id, qty]) =>
        qty > (variants.find((variant) => variant.id === id)?.stock ?? 0) + (oldQtyByVariant.get(id) ?? 0),
      );
      if (shortItem) {
        const available = (variants.find((variant) => variant.id === shortItem[0])?.stock ?? 0) + (oldQtyByVariant.get(shortItem[0]) ?? 0);
        showToast("error", `Qty melebihi stok tersedia (${available} pcs).`);
        return;
      }
    }
    formData.set("type", type);
    formData.set("reference_no", referenceNo);
    formData.set("transaction_date", date);
    formData.set("items", JSON.stringify(selectedItems));
    setBusy(true);
    try {
      const result = editingTransaction
        ? await updateStockTransactionAction(editingTransaction.id, formData)
        : await createStockTransactionAction(formData);
      if (result.error) {
        showToast("error", result.error);
        return;
      }
      setToastAfterClose(editingTransaction ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan dan stok diperbarui.");
      setItems([{ variantId: "", qty: "1", unitPrice: "" }]);
      setEditingTransaction(null);
      setPartyName("");
      setNotes("");
      setFormOpen(false);
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Transaksi belum berhasil disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelTransaction(transaction: TransactionRow) {
    if (!window.confirm(`Hapus transaksi ${transaction.reference_no}? Stok akan dikembalikan sesuai detail transaksi.`)) return;
    setDeletingTransactionId(transaction.id);
    try {
      const result = await deleteStockTransactionAction(transaction.id);
      if (result.error) {
        showToast("error", result.error);
        return;
      }
      showToast("success", "Transaksi dihapus dan stok disinkronkan.");
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Transaksi belum berhasil dibatalkan.");
    } finally {
      setDeletingTransactionId(null);
    }
  }

  return (
    <div className="space-y-8">
      <Button type="button" onClick={openNewTransaction}>
        <Plus aria-hidden="true" />
        {editingTransaction
          ? type === "inbound" ? "Edit barang masuk" : "Edit barang keluar"
          : type === "inbound" ? "Catat barang masuk" : "Catat barang keluar"}
      </Button>
      {formOpen && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-brand-navy/70 p-3 sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFormOpen(false);
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <section
            key={editingTransaction?.id ?? "new"}
            id="new-transaction"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-transaction-title"
            className="my-auto w-full max-w-4xl rounded-xl border border-brand-soft-blue/70 bg-background p-5 shadow-2xl sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="stock-transaction-title" className="text-xl font-semibold text-brand-navy">
                  {type === "inbound" ? "Catat barang masuk" : "Catat barang keluar"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">Stok varian akan disinkronkan otomatis oleh database.</p>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Tutup form transaksi" onClick={() => setFormOpen(false)}>
                <X aria-hidden="true" />
              </Button>
            </header>
        <form className="mt-5 space-y-5" onSubmit={submit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Tanggal transaksi
              <Input type="date" value={date} onChange={(event) => changeDate(event.target.value)} required />
            </label>
            <label className="grid gap-2 text-sm font-medium md:col-span-2">
              Nomor referensi
              <Input value={referenceNo} readOnly aria-readonly="true" required maxLength={100} className="bg-brand-cream font-mono text-brand-navy" />
              <span className="text-xs font-normal text-muted-foreground">Dibuat otomatis oleh sistem dan tidak dapat diubah.</span>
            </label>
            {type === "inbound" ? (
              <div className="grid gap-2 text-sm font-medium">
                <span>Supplier (opsional)</span>
                <QuickAddSelect
                  key={editingTransaction?.id ?? "new"}
                  name="supplier_id"
                  kind="supplier"
                  label="Supplier"
                  placeholder="Pilih supplier"
                  searchPlaceholder="Cari supplier..."
                  emptyLabel="Tanpa supplier"
                  value={editingTransaction?.supplier_id ?? ""}
                  options={suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
                />
              </div>
            ) : (
              <>
                <div className="grid gap-2 text-sm font-medium">
                  <span>Customer (opsional)</span>
                  <QuickAddSelect
                    key={editingTransaction?.id ?? "new"}
                    name="customer_id"
                    kind="customer"
                    label="Customer"
                    placeholder="Pilih customer"
                    searchPlaceholder="Cari customer..."
                    emptyLabel="Tanpa customer"
                    value={editingTransaction?.customer_id ?? ""}
                    options={customers.map((customer) => ({ value: customer.id, label: customer.name }))}
                  />
                </div>
                <label className="grid gap-2 text-sm font-medium">
                  Nama pembeli jika tidak memilih customer
                  <Input name="party_name" maxLength={200} value={partyName} onChange={(event) => setPartyName(event.target.value)} placeholder="Nama pembeli (opsional)" />
                </label>
              </>
            )}
            <label className="grid gap-2 text-sm font-medium md:col-span-2">
              Catatan (opsional)
              <textarea name="notes" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} className="min-h-20 rounded-md border border-brand-slate/40 bg-card px-3 py-2 text-sm text-brand-navy placeholder:text-brand-slate/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40" />
            </label>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-brand-navy">Item transaksi</h3>
            {items.map((item, index) => {
              const selectedVariant = variants.find((variant) => variant.id === item.variantId);
              const priorQty = editingTransaction?.items
                .filter((oldItem) => oldItem.variant_id === item.variantId)
                .reduce((sum, oldItem) => sum + oldItem.qty, 0) ?? 0;
              const availableStock = (selectedVariant?.stock ?? 0) + priorQty;
              const stockWarning = type === "outbound" && selectedVariant && Number(item.qty) > availableStock;
              return (
                <div key={index} className="grid gap-3 rounded-lg bg-brand-cream/60 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
                  <label className="grid gap-2 text-sm font-medium">
                    Produk / Varian
                    <SearchableSelect
                      ariaLabel={`Produk dan varian item ${index + 1}`}
                      placeholder="Pilih varian"
                      searchPlaceholder="Cari produk, warna, atau ukuran..."
                      value={item.variantId}
                      onValueChange={(value) => updateItem(index, { variantId: value })}
                      options={variants
                        .filter((variant) => type !== "outbound" || variant.stock > 0 || variant.id === item.variantId)
                        .map((variant) => ({ value: variant.id, label: itemLabel(variant) }))}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    Qty
                    <Input type="number" min={1} max={type === "outbound" ? availableStock : undefined} step={1} required value={item.qty} onChange={(event) => updateItem(index, { qty: event.target.value })} />
                    {stockWarning && <span className="text-xs font-medium text-destructive">Melebihi stok tersedia: {availableStock} pcs.</span>}
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    Harga satuan (opsional)
                    <CurrencyInput value={item.unitPrice} onValueChange={(value) => updateItem(index, { unitPrice: value })} placeholder="0" aria-label={`Harga satuan item ${index + 1}`} />
                  </label>
                  <Button type="button" size="icon" variant="outline" aria-label={`Hapus item ${index + 1}`} disabled={items.length === 1} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              );
            })}
            <Button type="button" variant="outline" onClick={() => setItems((current) => [...current, { variantId: "", qty: "1", unitPrice: "" }])}>
              <Plus aria-hidden="true" /> Tambah item
            </Button>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={busy}>{busy ? <LoadingIndicator label="Menyimpan..." /> : editingTransaction ? "Simpan perubahan" : "Simpan transaksi"}</Button>
          </div>
        </form>
          </section>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari no. referensi atau pihak terkait..." aria-label="Cari transaksi" />
          <p className="flex h-10 shrink-0 items-center rounded-md bg-brand-cream px-4 text-sm font-semibold text-brand-navy">
            Riwayat {type === "inbound" ? "barang masuk" : "barang keluar"}
          </p>
        </div>
        <Card className="overflow-hidden border-brand-soft-blue/70 shadow-sm">
          <Table className="min-w-[850px]">
            <TableHeader>
              <TableRow className="bg-brand-cream/70 hover:bg-brand-cream/70">
                <TableHead>Tanggal / Referensi</TableHead><TableHead>Tipe</TableHead><TableHead>Pihak terkait</TableHead><TableHead>Item</TableHead><TableHead>Total qty</TableHead><TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleTransactions.map((transaction) => {
                const totalQty = transaction.items.reduce((total, item) => total + item.qty, 0);
                const party = relatedName(transaction.supplier) ?? relatedName(transaction.customer) ?? transaction.party_name ?? "—";
                return (
                  <TableRow key={transaction.id}>
                    <TableCell><p>{transaction.transaction_date}</p><p className="mt-1 font-mono text-xs">{transaction.reference_no}</p></TableCell>
                    <TableCell><span className="rounded-full bg-brand-sage/20 px-2.5 py-1 text-xs font-semibold text-brand-navy">{transaction.type === "inbound" ? "Masuk" : "Keluar"}</span></TableCell>
                    <TableCell>{party}</TableCell>
                    <TableCell>{transaction.items.length}</TableCell>
                    <TableCell>{totalQty} pcs</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" disabled={deletingTransactionId !== null} onClick={() => openEditTransaction(transaction)}><Pencil aria-hidden="true" /> Edit</Button>
                        <Button type="button" size="sm" variant="destructive" disabled={deletingTransactionId !== null} onClick={() => void cancelTransaction(transaction)}>
                          {deletingTransactionId === transaction.id ? <LoadingIndicator label="Menghapus..." /> : "Hapus"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!visibleTransactions.length && <TableRow><TableCell className="py-12 text-center text-muted-foreground" colSpan={6}>Belum ada transaksi yang cocok.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  );
}
