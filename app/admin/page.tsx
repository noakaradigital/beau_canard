import Link from "next/link";
import { AlertTriangle, ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import {
  addTransactionCalendarDays,
  getTransactionDateKey,
  transactionDateTimeInputToIso,
  DEFAULT_STORE_TIME_ZONE,
} from "@/lib/admin/transaction-date";
import { createClient } from "@/lib/supabase/server";
import { getStoreDisplayName } from "@/lib/site-config";

export const instant = false;

function related<T>(value: T | T[] | null) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const settingsResult = await supabase
    .from("store_settings")
    .select("store_name,timezone")
    .eq("id", 1)
    .maybeSingle();
  if (settingsResult.error) throw settingsResult.error;
  const timeZone = settingsResult.data?.timezone ?? DEFAULT_STORE_TIME_ZONE;
  const todayKey = getTransactionDateKey(new Date(), timeZone);
  const startKey = addTransactionCalendarDays(todayKey, -29);
  const endKey = addTransactionCalendarDays(todayKey, 1);
  const startDate = transactionDateTimeInputToIso(`${startKey}T00:00`, timeZone);
  const endDate = transactionDateTimeInputToIso(`${endKey}T00:00`, timeZone);
  if (!startDate || !endDate) throw new Error("Rentang tanggal dashboard tidak valid.");
  const [products, categories, variantsCount, inquiriesResult, inquiryCount, transactionsResult, variantsResult] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("product_variants").select("*", { count: "exact", head: true }),
    supabase.from("inquiries").select("product_id,view_count"),
    supabase.from("inquiries").select("*", { count: "exact", head: true }),
    supabase.from("stock_transactions").select("id,type,transaction_date").gte("transaction_date", startDate).lt("transaction_date", endDate).in("type", ["inbound", "outbound"]),
    supabase.from("product_variants").select("id,product_id,stock,is_active,color_name,size,product:products!inner(id,name,category_id,category:categories(name))"),
  ]);
  if (products.error) throw products.error;
  if (categories.error) throw categories.error;
  if (variantsCount.error) throw variantsCount.error;
  if (inquiriesResult.error) throw inquiriesResult.error;
  if (inquiryCount.error) throw inquiryCount.error;
  if (transactionsResult.error) throw transactionsResult.error;
  if (variantsResult.error) throw variantsResult.error;

  const transactions = transactionsResult.data ?? [];
  const transactionIds = transactions.map((transaction) => transaction.id);
  const { data: itemRows, error: itemError } = transactionIds.length
    ? await supabase.from("stock_transaction_items").select("transaction_id,variant_id,qty").in("transaction_id", transactionIds)
    : { data: [], error: null };
  if (itemError) throw itemError;

  const trendByDate = new Map<string, { date: string; inbound: number; outbound: number }>();
  for (let offset = 0; offset < 30; offset += 1) {
    const key = addTransactionCalendarDays(startKey, offset);
    trendByDate.set(key, { date: key.slice(5), inbound: 0, outbound: 0 });
  }
  const transactionById = new Map(transactions.map((transaction) => [transaction.id, transaction]));
  const variantById = new Map((variantsResult.data ?? []).map((variant) => [variant.id, variant]));
  const productSales = new Map<string, { name: string; qty: number }>();
  for (const item of itemRows ?? []) {
    const transaction = transactionById.get(item.transaction_id);
    if (!transaction) continue;
    const day = trendByDate.get(getTransactionDateKey(transaction.transaction_date, timeZone));
    const flowType = transaction.type === "inbound" ? "inbound" : transaction.type === "outbound" ? "outbound" : null;
    if (day && flowType) {
      day[flowType] += item.qty;
    }
    if (transaction.type === "outbound") {
      const variant = variantById.get(item.variant_id);
      const product = related(variant?.product ?? null);
      if (product) {
        const aggregate = productSales.get(product.id) ?? { name: product.name, qty: 0 };
        aggregate.qty += item.qty;
        productSales.set(product.id, aggregate);
      }
    }
  }

  const activeVariants = (variantsResult.data ?? []).filter((variant) => variant.is_active);
  const categoryStock = new Map<string, number>();
  for (const variant of activeVariants) {
    const product = related(variant.product);
    const category = product ? related(product.category) : null;
    const categoryName = category?.name ?? "Tanpa kategori";
    categoryStock.set(categoryName, (categoryStock.get(categoryName) ?? 0) + variant.stock);
  }
  const stockByCategory = [...categoryStock.entries()]
    .map(([name, stock]) => ({ name, stock }))
    .sort((a, b) => b.stock - a.stock);
  const topProducts = [...productSales.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const lowStock = activeVariants
    .filter((variant) => variant.stock > 0 && variant.stock <= 5)
    .sort((a, b) => a.stock - b.stock);
  const totalStock = activeVariants.reduce((sum, variant) => sum + variant.stock, 0);
  const popular = new Map<string, number>();
  for (const row of inquiriesResult.data ?? []) {
    popular.set(row.product_id, (popular.get(row.product_id) ?? 0) + row.view_count);
  }
  const topProductId = [...popular.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topProduct = topProductId
    ? await supabase.from("products").select("name").eq("id", topProductId).maybeSingle()
    : null;
  if (topProduct?.error) throw topProduct.error;

  const counts = [
    ["Produk", products.count ?? 0],
    ["Kategori", categories.count ?? 0],
    ["Varian", variantsCount.count ?? 0],
    ["Total stok aktif", totalStock],
    ["Catatan minat", inquiryCount.count ?? 0],
  ] as const;
  const trend = [...trendByDate.values()];
  const storeName = getStoreDisplayName(settingsResult.data?.store_name);

  return (
    <div className="min-w-0 space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">{storeName} CMS</p>
        <h1 className="mt-1 text-4xl font-semibold text-brand-navy">Dashboard</h1>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        {counts.map(([label, value], index) => (
          <div
            key={label}
            className={`min-w-0 rounded-xl border border-brand-soft-blue/70 bg-card p-4 shadow-sm sm:p-5 ${index === counts.length - 1 ? "col-span-2 xl:col-span-1" : ""}`}
          >
            <p className="text-xs text-brand-slate sm:text-sm">{label}</p>
            <p className="mt-2 break-words text-2xl font-semibold text-brand-navy sm:text-3xl">{value}</p>
          </div>
        ))}
      </div>

      <DashboardCharts trend={trend} topProducts={topProducts} stockByCategory={stockByCategory} />

      <section className="min-w-0 rounded-xl border border-brand-gold/50 bg-brand-cream p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <AlertTriangle aria-hidden="true" className="size-5 text-brand-plum" />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-brand-navy">Peringatan stok menipis</h2>
              <p className="mt-1 text-sm text-brand-slate">Varian aktif dengan stok 1–5 pcs.</p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline"><Link href="/admin/transaksi/inbound">Catat barang masuk</Link></Button>
        </div>
        {lowStock.length ? (
          <ul className="mt-4 divide-y divide-brand-navy/10">
            {lowStock.map((variant) => {
              const product = related(variant.product);
              return (
                <li key={variant.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-navy">{product?.name ?? "Produk"} · {variant.color_name} · {variant.size}</p>
                    <p className="mt-1 text-sm text-brand-slate">{variant.stock} pcs tersisa</p>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/admin/transaksi/inbound?variant=${variant.id}#new-transaction`}><ArrowDownToLine aria-hidden="true" /> Catat inbound</Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-4 rounded-lg bg-card/70 p-4 text-sm text-brand-slate">Tidak ada varian yang stoknya menipis.</p>}
      </section>

      <div className="flex flex-wrap gap-2">
        <Button asChild><Link href="/admin/products">Kelola produk</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/categories">Kelola kategori</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/inquiries">Lihat minat · {topProduct?.data?.name ?? "belum ada data"}</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/laporan">Laporan stok</Link></Button>
      </div>
    </div>
  );
}
