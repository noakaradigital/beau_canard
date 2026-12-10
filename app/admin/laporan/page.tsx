import { StockReport } from "@/components/admin/stock-report";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function StockReportPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_transactions")
    .select("id,reference_no,type,transaction_date,party_name,supplier:suppliers(name),customer:customers(name),items:stock_transaction_items(id,qty,unit_price,variant:product_variants(color_name,size,product:products(name)))")
    .in("type", ["inbound", "outbound"])
    .order("transaction_date", { ascending: false });
  if (error) throw error;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Inventori</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">Laporan Stok</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ringkasan dan rincian mutasi inbound serta outbound.</p>
      </header>
      <StockReport transactions={data ?? []} />
    </div>
  );
}
