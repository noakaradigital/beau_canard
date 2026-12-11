import { StockReport } from "@/components/admin/stock-report";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/admin/transaction-date";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function StockReportPage() {
  const supabase = await createClient();
  const [transactionsResult, suppliersResult, customersResult, productsResult, variantsResult, settingsResult] = await Promise.all([
    supabase
      .from("stock_transactions")
      .select("id,reference_no,type,transaction_date,supplier_id,customer_id,party_name,supplier:suppliers(name),customer:customers(name),items:stock_transaction_items(id,qty,unit_price,variant:product_variants(id,product_id,color_name,size,product:products(id,name)))")
      .in("type", ["inbound", "outbound"])
      .order("transaction_date", { ascending: false }),
    supabase.from("suppliers").select("id,name").order("name"),
    supabase.from("customers").select("id,name").order("name"),
    supabase.from("products").select("id,name").order("name"),
    supabase.from("product_variants").select("id,product_id,color_name,size").order("color_name").order("size"),
    supabase.from("store_settings").select("timezone").eq("id", 1).maybeSingle(),
  ]);
  if (transactionsResult.error) throw transactionsResult.error;
  if (suppliersResult.error) throw suppliersResult.error;
  if (customersResult.error) throw customersResult.error;
  if (productsResult.error) throw productsResult.error;
  if (variantsResult.error) throw variantsResult.error;
  if (settingsResult.error) throw settingsResult.error;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Inventori</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">Laporan Stok</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ringkasan dan rincian mutasi inbound serta outbound.</p>
      </header>
      <StockReport
        transactions={transactionsResult.data ?? []}
        suppliers={suppliersResult.data ?? []}
        customers={customersResult.data ?? []}
        products={productsResult.data ?? []}
        variants={variantsResult.data ?? []}
        timeZone={settingsResult.data?.timezone ?? DEFAULT_STORE_TIME_ZONE}
      />
    </div>
  );
}
