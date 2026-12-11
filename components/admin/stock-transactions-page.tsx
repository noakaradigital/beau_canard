import { StockTransactionManager } from "@/components/admin/stock-transaction-manager";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/admin/transaction-date";
import { getStoreDisplayName } from "@/lib/site-config";
import { createClient } from "@/lib/supabase/server";

export async function StockTransactionsPage({
  type,
  searchParams,
}: {
  type: "inbound" | "outbound";
  searchParams: Promise<{ variant?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const [variantsResult, suppliersResult, customersResult, transactionsResult, storeSettingsResult] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id,color_name,size,stock,price,product:products(name,base_price)")
      .order("color_name")
      .order("size"),
    supabase.from("suppliers").select("id,name").order("name"),
    supabase.from("customers").select("id,name").order("name"),
    supabase
      .from("stock_transactions")
      .select("id,reference_no,type,transaction_date,supplier_id,customer_id,party_name,notes,supplier:suppliers(name,phone,address),customer:customers(name,phone,address),items:stock_transaction_items(id,variant_id,qty,unit_price,variant:product_variants(color_name,size,product:products(name)))")
      .eq("type", type)
      .order("transaction_date", { ascending: false }),
    supabase.from("store_settings").select("store_name,logo_url,whatsapp_number,address,instagram_url,shopee_url,tiktok_url,timezone").eq("id", 1).maybeSingle(),
  ]);
  if (variantsResult.error) throw variantsResult.error;
  if (suppliersResult.error) throw suppliersResult.error;
  if (customersResult.error) throw customersResult.error;
  if (transactionsResult.error) throw transactionsResult.error;
  if (storeSettingsResult.error) throw storeSettingsResult.error;

  const isInbound = type === "inbound";
  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Inventori</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">
          {isInbound ? "Barang Masuk" : "Barang Keluar"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isInbound
            ? "Catat stok masuk dari supplier dan lihat riwayat inbound."
            : "Catat stok keluar ke customer dan lihat riwayat outbound."}
        </p>
      </header>
      <StockTransactionManager
        variants={variantsResult.data ?? []}
        suppliers={suppliersResult.data ?? []}
        customers={customersResult.data ?? []}
        transactions={transactionsResult.data ?? []}
        forcedType={type}
        initialVariantId={params.variant ?? ""}
        store={{
          name: getStoreDisplayName(storeSettingsResult.data?.store_name),
          logoUrl: storeSettingsResult.data?.logo_url ?? "/images/logo.jpeg",
          phone: storeSettingsResult.data?.whatsapp_number ?? null,
          address: storeSettingsResult.data?.address ?? null,
          socials: [
            storeSettingsResult.data?.instagram_url ? `Instagram: ${storeSettingsResult.data.instagram_url}` : "",
            storeSettingsResult.data?.shopee_url ? `Shopee: ${storeSettingsResult.data.shopee_url}` : "",
            storeSettingsResult.data?.tiktok_url ? `TikTok: ${storeSettingsResult.data.tiktok_url}` : "",
          ].filter(Boolean),
        }}
        timeZone={storeSettingsResult.data?.timezone ?? DEFAULT_STORE_TIME_ZONE}
      />
    </div>
  );
}
