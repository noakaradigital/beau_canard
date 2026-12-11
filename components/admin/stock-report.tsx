"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPrice } from "@/lib/format";
import {
  addTransactionCalendarDays,
  formatTransactionDateTime,
  getStoreTimeZoneLabel,
  getTransactionDateKey,
} from "@/lib/admin/transaction-date";

type ReportType = "inbound" | "outbound";
type ReportTransaction = {
  id: string;
  reference_no: string;
  type: ReportType;
  transaction_date: string;
  supplier_id: string | null;
  customer_id: string | null;
  party_name: string | null;
  supplier: { name: string } | { name: string }[] | null;
  customer: { name: string } | { name: string }[] | null;
  items: {
    id: string;
    qty: number;
    unit_price: number | null;
    variant: {
      id: string;
      product_id: string;
      color_name: string;
      size: string;
      product: { id: string; name: string } | { id: string; name: string }[] | null;
    } | {
      id: string;
      product_id: string;
      color_name: string;
      size: string;
      product: { id: string; name: string } | { id: string; name: string }[] | null;
    }[] | null;
  }[];
};
type NamedOption = { id: string; name: string };
type VariantOption = { id: string; product_id: string; color_name: string; size: string };
type ReportRow = {
  transactionId: string;
  itemId: string;
  date: string;
  dateKey: string;
  reference: string;
  type: ReportType;
  partyId: string | null;
  party: string;
  productId: string;
  product: string;
  variantId: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: number | null;
  subtotal: number | null;
};
type SortKey = "date" | "reference" | "type" | "product" | "variant" | "party" | "qty" | "unitPrice" | "subtotal";

function firstName(value: { name: string } | { name: string }[] | null) {
  return Array.isArray(value) ? value[0]?.name : value?.name;
}

function productName(value: { id?: string; name: string } | { id?: string; name: string }[] | null) {
  return firstName(value) ?? "Produk tidak tersedia";
}

function transactionVariant(value: ReportTransaction["items"][number]["variant"]) {
  return Array.isArray(value) ? value[0] : value;
}

function dateString(date: Date, timeZone: string) {
  return getTransactionDateKey(date, timeZone);
}

export function StockReport({
  transactions,
  suppliers,
  customers,
  products,
  variants,
  timeZone,
}: {
  transactions: ReportTransaction[];
  suppliers: NamedOption[];
  customers: NamedOption[];
  products: NamedOption[];
  variants: VariantOption[];
  timeZone: string;
}) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState<"all" | ReportType>("all");
  const [supplierId, setSupplierId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({
    key: "date",
    direction: "desc",
  });

  const productNames = useMemo(() => new Map(products.map((product) => [product.id, product.name])), [products]);
  const rows = useMemo(() => transactions.flatMap((transaction) => transaction.items.map((item): ReportRow => {
    const variant = transactionVariant(item.variant);
    const relatedParty = transaction.type === "inbound"
      ? firstName(transaction.supplier)
      : firstName(transaction.customer);
    return {
      transactionId: transaction.id,
      itemId: item.id,
      date: transaction.transaction_date,
      dateKey: getTransactionDateKey(transaction.transaction_date, timeZone),
      reference: transaction.reference_no,
      type: transaction.type,
      partyId: transaction.type === "inbound" ? transaction.supplier_id : transaction.customer_id,
      party: relatedParty ?? transaction.party_name ?? "—",
      productId: variant?.product_id ?? "",
      product: productName(variant?.product ?? null),
      variantId: variant?.id ?? "",
      color: variant?.color_name ?? "—",
      size: variant?.size ?? "—",
      qty: item.qty,
      unitPrice: item.unit_price,
      subtotal: item.unit_price === null ? null : item.unit_price * item.qty,
    };
  })), [timeZone, transactions]);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const matchesDate = (!startDate || row.dateKey >= startDate) && (!endDate || row.dateKey <= endDate);
      const matchesType = type === "all" || row.type === type;
      const selectedPartyId = type === "inbound" ? supplierId : type === "outbound" ? customerId : "";
      const matchesParty = !selectedPartyId
        || (selectedPartyId === "__unassigned__" ? row.partyId === null : row.partyId === selectedPartyId);
      const matchesProduct = !productId || row.productId === productId;
      const matchesVariant = !variantId || row.variantId === variantId;
      const searchable = `${row.reference} ${row.party} ${row.product} ${row.color} ${row.size}`.toLocaleLowerCase();
      return matchesDate && matchesType && matchesParty && matchesProduct && matchesVariant
        && (!normalizedSearch || searchable.includes(normalizedSearch));
    });
  }, [customerId, endDate, productId, rows, search, startDate, supplierId, type, variantId]);

  const visibleRows = useMemo(() => {
    const direction = sort.direction === "asc" ? 1 : -1;
    function valueFor(row: ReportRow): string | number | null {
      switch (sort.key) {
        case "date": return row.date;
        case "reference": return row.reference;
        case "type": return row.type;
        case "product": return row.product;
        case "variant": return `${row.color} ${row.size}`;
        case "party": return row.party;
        case "qty": return row.qty;
        case "unitPrice": return row.unitPrice;
        case "subtotal": return row.subtotal;
      }
    }
    return [...filteredRows].sort((a, b) => {
      const left = valueFor(a);
      const right = valueFor(b);
      if (left === null) return right === null ? 0 : 1;
      if (right === null) return -1;
      const comparison = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: "base" });
      return comparison * direction;
    });
  }, [filteredRows, sort]);

  const inboundRows = filteredRows.filter((row) => row.type === "inbound");
  const outboundRows = filteredRows.filter((row) => row.type === "outbound");
  const inboundCount = new Set(inboundRows.map((row) => row.transactionId)).size;
  const outboundCount = new Set(outboundRows.map((row) => row.transactionId)).size;
  const inboundQty = inboundRows.reduce((sum, row) => sum + row.qty, 0);
  const outboundQty = outboundRows.reduce((sum, row) => sum + row.qty, 0);
  const totalValue = filteredRows.reduce((sum, row) => sum + (row.subtotal ?? 0), 0);
  const filteredVariants = productId ? variants.filter((variant) => variant.product_id === productId) : variants;
  const columns: { key: SortKey; label: string }[] = [
    { key: "date", label: `Tanggal & jam (${getStoreTimeZoneLabel(timeZone)})` },
    { key: "reference", label: "No. referensi" },
    { key: "type", label: "Tipe" },
    { key: "product", label: "Produk" },
    { key: "variant", label: "Varian" },
    { key: "party", label: "Pihak terkait" },
    { key: "qty", label: "Qty" },
    { key: "unitPrice", label: "Harga satuan" },
    { key: "subtotal", label: "Subtotal" },
  ];

  function applyPreset(preset: "today" | "week" | "month") {
    const now = new Date();
    const end = dateString(now, timeZone);
    if (preset === "today") {
      setStartDate(end);
      setEndDate(end);
    } else if (preset === "week") {
      setStartDate(addTransactionCalendarDays(end, -6));
      setEndDate(end);
    } else {
      setStartDate(`${end.slice(0, 7)}-01`);
      setEndDate(end);
    }
  }

  function exportCsv() {
    const rowsForCsv = [
      [`Tanggal & Jam (${getStoreTimeZoneLabel(timeZone)})`, "No. Referensi", "Tipe", "Produk", "Warna", "Ukuran", "Pihak", "Qty", "Harga Satuan", "Subtotal"],
      ...visibleRows.map((row) => [
        formatTransactionDateTime(row.date, timeZone),
        row.reference,
        row.type,
        row.product,
        row.color,
        row.size,
        row.party,
        String(row.qty),
        row.unitPrice === null ? "" : formatPrice(row.unitPrice),
        row.subtotal === null ? "" : formatPrice(row.subtotal),
      ]),
    ];
    const csv = `\uFEFF${rowsForCsv.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-stok-${dateString(new Date(), timeZone)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resetFilters() {
    setStartDate("");
    setEndDate("");
    setType("all");
    setSupplierId("");
    setCustomerId("");
    setProductId("");
    setVariantId("");
    setSearch("");
  }

  function sortBy(key: SortKey) {
    setSort((current) => current.key === key
      ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
      : { key, direction: "asc" });
  }

  const cards = [
    ["Transaksi inbound", inboundCount],
    ["Qty barang masuk", inboundQty],
    ["Transaksi outbound", outboundCount],
    ["Qty barang keluar", outboundQty],
    ["Estimasi nilai transaksi", formatPrice(totalValue)],
  ] as const;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-2 text-sm font-medium">Tanggal mulai ({getStoreTimeZoneLabel(timeZone)})<Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label className="grid gap-2 text-sm font-medium">Tanggal selesai ({getStoreTimeZoneLabel(timeZone)})<Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="stock-report-type">Tipe</label>
            <SearchableSelect
              id="stock-report-type"
              ariaLabel="Tipe transaksi laporan stok"
              placeholder="Semua tipe"
              searchPlaceholder="Cari tipe..."
              value={type}
              onValueChange={(value) => {
                setType(value as "all" | ReportType);
                setSupplierId("");
                setCustomerId("");
              }}
              options={[
                { value: "all", label: "Semua" },
                { value: "inbound", label: "Inbound" },
                { value: "outbound", label: "Outbound" },
              ]}
            />
          </div>
          {type === "inbound" && (
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="stock-report-supplier">Supplier</label>
              <SearchableSelect
                id="stock-report-supplier"
                ariaLabel="Filter berdasarkan supplier"
                placeholder="Semua supplier"
                searchPlaceholder="Cari supplier..."
                value={supplierId}
                onValueChange={setSupplierId}
                options={[
                  { value: "", label: "Semua supplier" },
                  { value: "__unassigned__", label: "Tanpa supplier" },
                  ...suppliers.map(({ id, name }) => ({ value: id, label: name })),
                ]}
              />
            </div>
          )}
          {type === "outbound" && (
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="stock-report-customer">Customer</label>
              <SearchableSelect
                id="stock-report-customer"
                ariaLabel="Filter berdasarkan customer"
                placeholder="Semua customer"
                searchPlaceholder="Cari customer..."
                value={customerId}
                onValueChange={setCustomerId}
                options={[
                  { value: "", label: "Semua customer" },
                  { value: "__unassigned__", label: "Tanpa customer" },
                  ...customers.map(({ id, name }) => ({ value: id, label: name })),
                ]}
              />
            </div>
          )}
          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="stock-report-product">Produk</label>
            <SearchableSelect
              id="stock-report-product"
              ariaLabel="Filter berdasarkan produk"
              placeholder="Semua produk"
              searchPlaceholder="Cari produk..."
              value={productId}
              onValueChange={(value) => {
                setProductId(value);
                setVariantId("");
              }}
              options={[{ value: "", label: "Semua produk" }, ...products.map(({ id, name }) => ({ value: id, label: name }))]}
            />
          </div>
          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="stock-report-variant">Varian</label>
            <SearchableSelect
              id="stock-report-variant"
              ariaLabel="Filter berdasarkan varian"
              placeholder="Semua varian"
              searchPlaceholder="Cari warna atau ukuran..."
              value={variantId}
              onValueChange={setVariantId}
              options={[
                { value: "", label: "Semua varian" },
                ...filteredVariants.map((variant) => ({
                  value: variant.id,
                  label: `${productNames.get(variant.product_id) ?? "Produk"} - ${variant.color_name} - ${variant.size}`,
                })),
              ]}
            />
          </div>
          <label className="grid gap-2 text-sm font-medium xl:col-span-2">
            Pencarian
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Referensi, customer/supplier, produk, atau varian..." />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("today")}>Hari ini</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("week")}>7 hari terakhir</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("month")}>Bulan ini</Button>
          <Button type="button" size="sm" variant="outline" onClick={resetFilters}>Reset filter</Button>
          <Button type="button" size="sm" className="sm:ml-auto" onClick={exportCsv}><Download aria-hidden="true" /> Export CSV</Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value]) => (
          <article key={label} className="rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm">
            <p className="text-sm text-brand-slate">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-brand-navy">{value}</p>
          </article>
        ))}
      </section>

      <Card className="overflow-x-auto border-brand-soft-blue/70 shadow-sm">
        <Table className="min-w-[1250px]">
          <TableHeader>
            <TableRow className="bg-brand-cloud-blue/70 hover:bg-brand-cloud-blue/70">
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button
                    type="button"
                    onClick={() => sortBy(column.key)}
                    className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-brand-navy hover:text-brand-slate"
                  >
                    {column.label}
                    {sort.key !== column.key
                      ? <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
                      : sort.direction === "asc"
                        ? <ArrowUp aria-hidden="true" className="size-3.5" />
                        : <ArrowDown aria-hidden="true" className="size-3.5" />}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.itemId}>
                <TableCell className="whitespace-nowrap">{formatTransactionDateTime(row.date, timeZone)}</TableCell>
                <TableCell className="font-mono text-xs">{row.reference}</TableCell>
                <TableCell><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.type === "inbound" ? "bg-brand-mint/50 text-brand-navy" : "bg-brand-soft-plum/55 text-brand-navy"}`}>{row.type === "inbound" ? "Masuk" : "Keluar"}</span></TableCell>
                <TableCell className="font-medium">{row.product}</TableCell>
                <TableCell>{row.color} / {row.size}</TableCell>
                <TableCell>{row.party}</TableCell>
                <TableCell>{row.qty}</TableCell>
                <TableCell>{row.unitPrice === null ? "—" : formatPrice(row.unitPrice)}</TableCell>
                <TableCell>{row.subtotal === null ? "—" : formatPrice(row.subtotal)}</TableCell>
              </TableRow>
            ))}
            {!visibleRows.length && <TableRow><TableCell className="py-12 text-center text-muted-foreground" colSpan={columns.length}>Tidak ada mutasi untuk filter ini.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
