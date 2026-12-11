"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { useAdminToast } from "@/components/admin/admin-toast-provider";
import { formatPrice } from "@/lib/format";
import { compareAdminSortValues, type AdminSortDirection } from "@/lib/admin/table";
import { formatTransactionDateTime } from "@/lib/admin/transaction-date";

type Relation<T> = T | T[] | null;
type Contact = { name: string; phone: string | null; address: string | null };

export type StockTransactionDetailTransaction = {
  id: string;
  reference_no: string;
  type: "inbound" | "outbound" | "adjustment";
  transaction_date: string;
  party_name: string | null;
  notes: string | null;
  supplier: Relation<Contact>;
  customer: Relation<Contact>;
  items: {
    id: string;
    variant_id: string;
    qty: number;
    unit_price: number | null;
    variant: Relation<{
      color_name: string;
      size: string;
      product: Relation<{ name: string }>;
    }>;
  }[];
};

type StoreInvoiceInfo = {
  name: string;
  phone: string | null;
  address: string | null;
};
type DetailItemSortKey = "product" | "variant" | "qty" | "unit_price" | "subtotal";

function firstRelation<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawLines(
  context: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
) {
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
}

async function downloadInvoiceImage(
  transaction: StockTransactionDetailTransaction,
  store: StoreInvoiceInfo,
  timeZone: string,
) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Invoice gambar tidak dapat dibuat di browser ini.");

  const navy = "#1E3143";
  const slate = "#536273";
  const ink = "#1B1B19";
  const cream = "#F3E8DC";
  const paper = "#FFFCF7";
  const alternate = "#F8F3EC";
  const border = "#E3D9CE";
  const gold = "#EED224";
  const paleGold = "#F8E98A";
  const margin = 44;
  const contentWidth = canvas.width - margin * 2;
  const headingFamily = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-archivo-narrow").trim() || "Arial";
  const bodyFamily = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-nunito-sans").trim() || "Arial";
  const sloganFamily = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-fraunces").trim() || "Georgia";
  const headingFont = (weight: number, size: number) => `${weight} ${size}px ${headingFamily}, sans-serif`;
  const bodyFont = (weight: number, size: number) => `${weight} ${size}px ${bodyFamily}, sans-serif`;
  const sloganFont = (size: number) => `italic ${size}px ${sloganFamily}, serif`;
  const customer = firstRelation(transaction.customer);
  const customerName = customer?.name ?? transaction.party_name ?? "Customer";
  const storeContact = [
    store.phone?.trim() ? `Telp/WhatsApp: ${store.phone.trim()}` : "",
    store.address?.trim() ? `Alamat: ${store.address.trim()}` : "",
  ].filter(Boolean).join("  •  ");
  const customerContact = [
    customer?.phone?.trim() ? `Telp: ${customer.phone.trim()}` : "",
    customer?.address?.trim() ? customer.address.trim() : "",
  ].filter(Boolean).join("  •  ");
  context.font = bodyFont(400, 22);
  const storeContactLines = wrapText(context, storeContact, contentWidth - 56);
  const customerContactLines = wrapText(context, customerContact, contentWidth - 44);
  const itemRows = transaction.items.map((item) => {
    const variant = firstRelation(item.variant);
    const product = firstRelation(variant?.product ?? null)?.name ?? "Produk tidak tersedia";
    return {
      item,
      product,
      description: `${variant?.color_name ?? "—"} / ${variant?.size ?? "—"}`,
      productLines: [] as string[],
    };
  });
  const hasMissingPrice = transaction.items.some((item) => item.unit_price === null);

  itemRows.forEach((row) => {
    context.font = headingFont(600, 27);
    row.productLines = wrapText(context, row.product, contentWidth - 116);
  });
  const itemHeights = itemRows.map((row) => Math.max(150, 112 + row.productLines.length * 32));
  const headerTop = 28;
  const headerBottom = Math.max(245, 180 + storeContactLines.length * 28);
  const referenceTop = headerBottom + 18;
  const referenceHeight = 112;
  const customerTop = referenceTop + referenceHeight + 16;
  const customerHeight = customerContactLines.length
    ? 120 + (customerContactLines.length - 1) * 28
    : 92;
  const itemsTitleY = customerTop + customerHeight + 42;
  const rowsTop = itemsTitleY + 26;
  const rowGap = 12;
  const rowsBottom = rowsTop
    + itemHeights.reduce((sum, height) => sum + height, 0)
    + Math.max(0, itemRows.length - 1) * rowGap;
  const notesTop = rowsBottom + 32;
  const noteText = transaction.notes?.trim() ?? "";
  const notesWidth = contentWidth - 44;
  context.font = bodyFont(400, 24);
  const notesLines = noteText ? wrapText(context, noteText, notesWidth) : [];
  context.font = bodyFont(400, 22);
  const missingPriceLines = hasMissingPrice
    ? wrapText(context, "Total belum lengkap karena ada harga yang belum diisi.", notesWidth)
    : [];
  const showNotes = notesLines.length > 0 || missingPriceLines.length > 0;
  const notesHeight = showNotes
    ? Math.max(92, 60 + notesLines.length * 30 + missingPriceLines.length * 28)
    : 0;
  const totalTop = notesTop + notesHeight + (showNotes ? 16 : 0);
  const totalHeight = 100;
  canvas.height = Math.max(960, totalTop + totalHeight + 84);

  const drawingContext = canvas.getContext("2d");
  if (!drawingContext) throw new Error("Invoice gambar tidak dapat dibuat di browser ini.");
  drawingContext.fillStyle = cream;
  drawingContext.fillRect(0, 0, canvas.width, canvas.height);
  drawingContext.fillStyle = navy;
  drawingContext.fillRect(margin, headerTop, contentWidth, headerBottom - headerTop);
  drawingContext.fillStyle = gold;
  drawingContext.fillRect(margin, headerTop, 7, headerBottom - headerTop);
  drawingContext.textAlign = "left";
  drawingContext.font = bodyFont(700, 19);
  drawingContext.fillStyle = gold;
  drawingContext.fillText("INVOICE PENJUALAN", margin + 28, 60);
  drawingContext.font = headingFont(700, 50);
  drawingContext.fillStyle = paper;
  drawingContext.fillText(store.name, margin + 28, 112, contentWidth - 56);
  drawingContext.font = sloganFont(24);
  drawingContext.fillStyle = paleGold;
  drawingContext.fillText("For a brighter everyday", margin + 28, 149);
  drawingContext.font = bodyFont(400, 22);
  drawingContext.fillStyle = paper;
  drawLines(drawingContext, storeContactLines, margin + 28, 190, 28);

  const invoiceDate = formatTransactionDateTime(transaction.transaction_date, timeZone);
  drawingContext.fillStyle = paper;
  drawingContext.fillRect(margin, referenceTop, contentWidth, referenceHeight);
  drawingContext.fillStyle = border;
  drawingContext.fillRect(margin + contentWidth / 2, referenceTop + 18, 1, referenceHeight - 36);
  drawingContext.fillStyle = slate;
  drawingContext.font = bodyFont(700, 18);
  drawingContext.fillText("NO. REFERENSI", margin + 18, referenceTop + 34);
  drawingContext.fillText("TANGGAL", margin + contentWidth / 2 + 20, referenceTop + 34);
  drawingContext.fillStyle = ink;
  drawingContext.font = headingFont(700, 24);
  drawingContext.fillText(transaction.reference_no, margin + 18, referenceTop + 74, contentWidth / 2 - 34);
  drawingContext.font = headingFont(600, 18);
  drawingContext.fillText(invoiceDate, margin + contentWidth / 2 + 20, referenceTop + 74, contentWidth / 2 - 38);

  drawingContext.fillStyle = paper;
  drawingContext.fillRect(margin, customerTop, contentWidth, customerHeight);
  drawingContext.fillStyle = gold;
  drawingContext.fillRect(margin, customerTop, 6, customerHeight);
  drawingContext.fillStyle = slate;
  drawingContext.font = bodyFont(700, 18);
  drawingContext.fillText("DITAGIHKAN KEPADA", margin + 22, customerTop + 28);
  drawingContext.fillStyle = ink;
  drawingContext.font = headingFont(700, 32);
  drawingContext.fillText(customerName, margin + 22, customerTop + 64, contentWidth - 44);
  drawingContext.fillStyle = slate;
  drawingContext.font = bodyFont(400, 22);
  drawLines(drawingContext, customerContactLines, margin + 22, customerTop + 96, 28);

  drawingContext.fillStyle = ink;
  drawingContext.font = headingFont(700, 30);
  drawingContext.fillText("RINCIAN PESANAN", margin, itemsTitleY);
  drawingContext.fillStyle = slate;
  drawingContext.font = bodyFont(600, 20);
  drawingContext.textAlign = "right";
  drawingContext.fillText(`${transaction.items.length} jenis barang`, canvas.width - margin, itemsTitleY);
  drawingContext.textAlign = "left";

  let rowY = rowsTop;
  let total = 0;
  itemRows.forEach((row, index) => {
    const rowHeight = itemHeights[index];
    drawingContext.fillStyle = index % 2 === 0 ? paper : alternate;
    drawingContext.fillRect(margin, rowY, contentWidth, rowHeight);
    drawingContext.strokeStyle = border;
    drawingContext.strokeRect(margin, rowY, contentWidth, rowHeight);
    drawingContext.beginPath();
    drawingContext.arc(margin + 31, rowY + 36, 16, 0, Math.PI * 2);
    drawingContext.fillStyle = paleGold;
    drawingContext.fill();
    drawingContext.fillStyle = navy;
    drawingContext.font = bodyFont(700, 16);
    drawingContext.textAlign = "center";
    drawingContext.fillText(String(index + 1).padStart(2, "0"), margin + 31, rowY + 42);
    drawingContext.textAlign = "left";
    drawingContext.fillStyle = ink;
    drawingContext.font = headingFont(600, 27);
    drawLines(drawingContext, row.productLines, margin + 58, rowY + 40, 32);
    drawingContext.fillStyle = slate;
    drawingContext.font = bodyFont(400, 22);
    drawingContext.fillText(row.description, margin + 58, rowY + 40 + row.productLines.length * 32, contentWidth - 78);
    const metricsTop = rowY + rowHeight - 48;
    drawingContext.strokeStyle = border;
    drawingContext.beginPath();
    drawingContext.moveTo(margin + 18, metricsTop - 8);
    drawingContext.lineTo(canvas.width - margin - 18, metricsTop - 8);
    drawingContext.stroke();
    drawingContext.fillStyle = ink;
    drawingContext.font = bodyFont(400, 21);
    drawingContext.textAlign = "left";
    const unitPrice = row.item.unit_price === null ? "—" : formatPrice(row.item.unit_price);
    drawingContext.fillText(`Qty ${row.item.qty} × ${unitPrice}`, margin + 18, metricsTop + 24, contentWidth - 210);
    const subtotal = row.item.unit_price === null ? null : row.item.unit_price * row.item.qty;
    if (subtotal !== null) total += subtotal;
    drawingContext.textAlign = "right";
    drawingContext.font = bodyFont(700, 22);
    drawingContext.fillText(subtotal === null ? "—" : formatPrice(subtotal), canvas.width - margin - 18, metricsTop + 24);
    rowY += rowHeight + rowGap;
  });

  if (showNotes) {
    drawingContext.fillStyle = paper;
    drawingContext.fillRect(margin, notesTop, contentWidth, notesHeight);
    drawingContext.fillStyle = gold;
    drawingContext.fillRect(margin, notesTop, 6, notesHeight);
    drawingContext.fillStyle = slate;
    drawingContext.textAlign = "left";
    drawingContext.font = bodyFont(700, 18);
    drawingContext.fillText(notesLines.length ? "CATATAN" : "INFORMASI", margin + 22, notesTop + 28);
    drawingContext.font = bodyFont(400, 22);
    drawLines(drawingContext, notesLines, margin + 22, notesTop + 60, 30);
    if (missingPriceLines.length) {
      drawingContext.fillStyle = slate;
      drawingContext.font = bodyFont(400, 20);
      const warningTop = notesTop + 60 + (notesLines.length ? notesLines.length * 30 + 4 : 0);
      drawLines(drawingContext, missingPriceLines, margin + 22, warningTop, 26);
    }
  }

  drawingContext.fillStyle = navy;
  drawingContext.fillRect(margin, totalTop, contentWidth, totalHeight);
  drawingContext.fillStyle = gold;
  drawingContext.fillRect(margin, totalTop, 6, totalHeight);
  drawingContext.fillStyle = cream;
  drawingContext.font = bodyFont(700, 20);
  drawingContext.textAlign = "left";
  drawingContext.fillText("TOTAL TAGIHAN", margin + 22, totalTop + 61);
  drawingContext.font = headingFont(700, 36);
  drawingContext.textAlign = "right";
  drawingContext.fillText(hasMissingPrice ? "Belum lengkap" : formatPrice(total), canvas.width - margin - 22, totalTop + 64);
  drawingContext.textAlign = "center";
  drawingContext.fillStyle = slate;
  drawingContext.font = sloganFont(21);
  drawingContext.fillText(`Terima kasih telah berbelanja di ${store.name}.`, canvas.width / 2, canvas.height - 36);

  return new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Invoice gambar gagal diunduh."));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${transaction.reference_no.replace(/[^a-zA-Z0-9-_]/g, "-")}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}

export function StockTransactionDetails({
  transaction,
  store,
  timeZone,
}: {
  transaction: StockTransactionDetailTransaction;
  store: StoreInvoiceInfo;
  timeZone: string;
}) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [itemSort, setItemSort] = useState<{
    key: DetailItemSortKey;
    direction: AdminSortDirection;
  } | null>(null);
  const showToast = useAdminToast();
  const supplier = firstRelation(transaction.supplier);
  const customer = firstRelation(transaction.customer);
  const party = transaction.type === "inbound"
    ? supplier?.name ?? transaction.party_name ?? "—"
    : customer?.name ?? transaction.party_name ?? "—";
  const totalQty = transaction.items.reduce((sum, item) => sum + item.qty, 0);
  const total = transaction.items.reduce((sum, item) => sum + (item.unit_price === null ? 0 : item.unit_price * item.qty), 0);
  const hasMissingPrice = transaction.items.some((item) => item.unit_price === null);
  const sortedItems = itemSort
    ? [...transaction.items].sort((first, second) => {
        const valueFor = (item: StockTransactionDetailTransaction["items"][number]) => {
          const variant = firstRelation(item.variant);
          switch (itemSort.key) {
            case "product": return firstRelation(variant?.product ?? null)?.name ?? "";
            case "variant": return `${variant?.color_name ?? ""} ${variant?.size ?? ""}`;
            case "qty": return item.qty;
            case "unit_price": return item.unit_price;
            case "subtotal": return item.unit_price === null ? null : item.unit_price * item.qty;
          }
        };
        return compareAdminSortValues(valueFor(first), valueFor(second), itemSort.direction);
      })
    : transaction.items;

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function sortHeader(label: string, key: DetailItemSortKey, alignRight = false) {
    const active = itemSort?.key === key;
    return (
      <th
        scope="col"
        aria-sort={active ? (itemSort.direction === "asc" ? "ascending" : "descending") : "none"}
        className={`px-3 py-3 font-semibold ${alignRight ? "text-right" : "text-left"}`}
      >
        <button
          type="button"
          onClick={() => setItemSort((current) => current?.key === key
            ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
            : { key, direction: "asc" })}
          className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-brand-plum ${alignRight ? "ml-auto" : ""}`}
        >
          {label}
          {!active
            ? <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
            : itemSort.direction === "asc"
              ? <ArrowUp aria-hidden="true" className="size-3.5" />
              : <ArrowDown aria-hidden="true" className="size-3.5" />}
        </button>
      </th>
    );
  }

  async function downloadInvoice() {
    setDownloading(true);
    try {
      await downloadInvoiceImage(transaction, store, timeZone);
      showToast("success", "Invoice berhasil diunduh dalam format PNG.");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Invoice belum berhasil diunduh.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Eye aria-hidden="true" /> Detail
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-[75] grid place-items-center overflow-y-auto bg-brand-navy/70 p-3 sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`transaction-detail-${transaction.id}`}
            className="my-auto w-full max-w-3xl rounded-xl border border-brand-soft-blue/70 bg-background p-5 shadow-2xl sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-sage">
                  Detail {transaction.type === "inbound" ? "Barang Masuk" : "Barang Keluar"}
                </p>
                <h2 id={`transaction-detail-${transaction.id}`} className="mt-1 text-xl font-semibold text-brand-navy">
                  {transaction.reference_no}
                </h2>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Tutup detail transaksi" onClick={() => setOpen(false)}>
                <X aria-hidden="true" />
              </Button>
            </header>
            <dl className="grid gap-4 rounded-lg bg-brand-cream/60 p-4 sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase text-brand-slate">Tanggal & jam transaksi</dt><dd className="mt-1 text-sm font-medium text-brand-navy">{formatTransactionDateTime(transaction.transaction_date, timeZone)}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-brand-slate">{transaction.type === "inbound" ? "Supplier" : "Customer"}</dt><dd className="mt-1 text-sm font-medium text-brand-navy">{party}</dd></div>
              {(transaction.type === "inbound" ? supplier : customer)?.phone && (
                <div><dt className="text-xs font-semibold uppercase text-brand-slate">Telepon</dt><dd className="mt-1 text-sm text-brand-navy">{(transaction.type === "inbound" ? supplier : customer)?.phone}</dd></div>
              )}
              {(transaction.type === "inbound" ? supplier : customer)?.address && (
                <div><dt className="text-xs font-semibold uppercase text-brand-slate">Alamat pihak terkait</dt><dd className="mt-1 text-sm text-brand-navy">{(transaction.type === "inbound" ? supplier : customer)?.address}</dd></div>
              )}
              <div><dt className="text-xs font-semibold uppercase text-brand-slate">Jumlah item</dt><dd className="mt-1 text-sm font-medium text-brand-navy">{transaction.items.length} baris / {totalQty} pcs</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-brand-slate">Catatan</dt><dd className="mt-1 text-sm text-brand-navy">{transaction.notes?.trim() || "—"}</dd></div>
            </dl>
            <div className="mt-5 overflow-x-auto rounded-lg border border-brand-soft-blue/70">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-brand-cream/70 text-brand-navy">
                  <tr>
                    {sortHeader("Produk", "product")}
                    {sortHeader("Varian", "variant")}
                    {sortHeader("Qty", "qty")}
                    {sortHeader("Harga satuan", "unit_price")}
                    {sortHeader("Subtotal", "subtotal", true)}
                  </tr>
                </thead>
                <tbody>
                  {sortedItems.map((item) => {
                    const variant = firstRelation(item.variant);
                    const product = firstRelation(variant?.product ?? null);
                    return (
                      <tr key={item.id} className="border-t border-brand-soft-blue/50">
                        <td className="px-3 py-3 font-medium text-brand-navy">{product?.name ?? "Produk tidak tersedia"}</td>
                        <td className="px-3 py-3 text-xs text-muted-foreground">{variant?.color_name ?? "—"} / {variant?.size ?? "—"}</td>
                        <td className="px-3 py-3">{item.qty}</td>
                        <td className="px-3 py-3">{item.unit_price === null ? "—" : formatPrice(item.unit_price)}</td>
                        <td className="px-3 py-3 text-right">{item.unit_price === null ? "—" : formatPrice(item.unit_price * item.qty)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-brand-soft-blue/70 bg-brand-cream/40">
                  <tr><th colSpan={4} className="px-3 py-3 text-right font-semibold text-brand-navy">Total</th><td className="px-3 py-3 text-right font-semibold text-brand-navy">{hasMissingPrice ? "Belum lengkap" : formatPrice(total)}</td></tr>
                </tfoot>
              </table>
            </div>
            {transaction.type === "outbound" && (
              <div className="mt-5 flex justify-end">
                <Button type="button" disabled={downloading} onClick={() => void downloadInvoice()}>
                  {downloading ? <LoadingIndicator label="Membuat gambar..." /> : <><Download aria-hidden="true" /> Unduh invoice PNG</>}
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
