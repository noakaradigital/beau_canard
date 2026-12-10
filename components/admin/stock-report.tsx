"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPrice } from "@/lib/format";

type ReportTransaction = {
  id: string;
  reference_no: string;
  type: "inbound" | "outbound" | "adjustment";
  transaction_date: string;
  party_name: string | null;
  supplier: { name: string } | { name: string }[] | null;
  customer: { name: string } | { name: string }[] | null;
  items: {
    id: string;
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

function firstName(value: { name: string } | { name: string }[] | null) {
  return Array.isArray(value) ? value[0]?.name : value?.name;
}

function productName(value: { name: string } | { name: string }[] | null) {
  return firstName(value) ?? "Produk tidak tersedia";
}

function dateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function StockReport({ transactions }: { transactions: ReportTransaction[] }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState("all");

  const visibleTransactions = useMemo(() => transactions.filter((transaction) => {
    const transactionDate = transaction.transaction_date.slice(0, 10);
    return (!startDate || transactionDate >= startDate)
      && (!endDate || transactionDate <= endDate)
      && (type === "all" || transaction.type === type);
  }), [endDate, startDate, transactions, type]);

  const inbound = visibleTransactions.filter((transaction) => transaction.type === "inbound");
  const outbound = visibleTransactions.filter((transaction) => transaction.type === "outbound");
  const inboundQty = inbound.reduce((sum, transaction) => sum + transaction.items.reduce((qty, item) => qty + item.qty, 0), 0);
  const outboundQty = outbound.reduce((sum, transaction) => sum + transaction.items.reduce((qty, item) => qty + item.qty, 0), 0);
  const totalValue = visibleTransactions.reduce((sum, transaction) => sum + transaction.items.reduce((itemSum, item) => itemSum + (item.unit_price === null ? 0 : item.unit_price * item.qty), 0), 0);

  function applyPreset(preset: "today" | "week" | "month") {
    const now = new Date();
    const end = dateString(now);
    if (preset === "today") {
      setStartDate(end);
      setEndDate(end);
    } else if (preset === "week") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setStartDate(dateString(start));
      setEndDate(end);
    } else {
      setStartDate(dateString(new Date(now.getFullYear(), now.getMonth(), 1)));
      setEndDate(end);
    }
  }

  function exportCsv() {
    const rows = [
      ["Tanggal", "No. Referensi", "Tipe", "Produk", "Warna", "Ukuran", "Pihak", "Qty", "Harga Satuan", "Subtotal"],
      ...visibleTransactions.flatMap((transaction) => transaction.items.map((item) => {
        const party = firstName(transaction.supplier) ?? firstName(transaction.customer) ?? transaction.party_name ?? "";
        const variant = Array.isArray(item.variant) ? item.variant[0] : item.variant;
        return [
          transaction.transaction_date.slice(0, 10),
          transaction.reference_no,
          transaction.type,
          productName(variant?.product ?? null),
          variant?.color_name ?? "",
          variant?.size ?? "",
          party,
          String(item.qty),
          item.unit_price === null ? "" : formatPrice(item.unit_price),
          item.unit_price === null ? "" : formatPrice(item.unit_price * item.qty),
        ];
      })),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-stok-${dateString(new Date())}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const cards = [
    ["Transaksi inbound", inbound.length],
    ["Qty barang masuk", inboundQty],
    ["Transaksi outbound", outbound.length],
    ["Qty barang keluar", outboundQty],
    ["Estimasi nilai transaksi", formatPrice(totalValue)],
  ] as const;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-medium">Tanggal mulai<Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label className="grid gap-2 text-sm font-medium">Tanggal selesai<Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
          <div className="grid gap-2 text-sm font-medium">
            <label htmlFor="stock-report-type">Tipe</label>
            <SearchableSelect
              id="stock-report-type"
              ariaLabel="Tipe transaksi laporan stok"
              placeholder="Semua tipe"
              searchPlaceholder="Cari tipe..."
              value={type}
              onValueChange={setType}
              options={[
                { value: "all", label: "Semua" },
                { value: "inbound", label: "Inbound" },
                { value: "outbound", label: "Outbound" },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("today")}>Hari ini</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("week")}>7 hari terakhir</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("month")}>Bulan ini</Button>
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

      <Card className="overflow-hidden border-brand-soft-blue/70 shadow-sm">
        <Table className="min-w-[1050px]">
          <TableHeader>
            <TableRow className="bg-brand-cream/70 hover:bg-brand-cream/70">
              <TableHead>Tanggal / Referensi</TableHead><TableHead>Tipe</TableHead><TableHead>Produk & varian</TableHead><TableHead>Pihak terkait</TableHead><TableHead>Qty</TableHead><TableHead>Harga satuan</TableHead><TableHead>Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleTransactions.flatMap((transaction) => transaction.items.map((item) => {
              const party = firstName(transaction.supplier) ?? firstName(transaction.customer) ?? transaction.party_name ?? "—";
              const variant = Array.isArray(item.variant) ? item.variant[0] : item.variant;
              return (
                <TableRow key={item.id}>
                  <TableCell><p>{transaction.transaction_date.slice(0, 10)}</p><p className="mt-1 font-mono text-xs">{transaction.reference_no}</p></TableCell>
                  <TableCell><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${transaction.type === "inbound" ? "bg-brand-sage/20 text-brand-navy" : "bg-brand-soft-plum/50 text-brand-plum"}`}>{transaction.type === "inbound" ? "Masuk" : "Keluar"}</span></TableCell>
                  <TableCell><p className="font-medium">{productName(variant?.product ?? null)}</p><p className="mt-1 text-xs text-muted-foreground">{variant?.color_name ?? "—"} / {variant?.size ?? "—"}</p></TableCell>
                  <TableCell>{party}</TableCell><TableCell>{item.qty}</TableCell>
                  <TableCell>{item.unit_price === null ? "—" : formatPrice(item.unit_price)}</TableCell>
                  <TableCell>{item.unit_price === null ? "—" : formatPrice(item.unit_price * item.qty)}</TableCell>
                </TableRow>
              );
            }))}
            {!visibleTransactions.some((transaction) => transaction.items.length > 0) && <TableRow><TableCell className="py-12 text-center text-muted-foreground" colSpan={7}>Tidak ada mutasi untuk filter ini.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
