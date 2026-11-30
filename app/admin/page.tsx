import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [products, categories, variants, inquiries] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("product_variants").select("*", { count: "exact", head: true }),
    supabase.from("inquiries").select("product_id,variant_id").limit(1000),
  ]);

  const counts = {
    products: products.count ?? 0,
    categories: categories.count ?? 0,
    variants: variants.count ?? 0,
  };

  const popular = new Map<string, number>();
  for (const row of inquiries.data ?? []) {
    popular.set(row.product_id, (popular.get(row.product_id) ?? 0) + 1);
  }
  const topProductId = [...popular.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topProduct = topProductId
    ? (await supabase.from("products").select("name").eq("id", topProductId).maybeSingle()).data
    : null;

  return (
    <div>
      <h1 className="text-4xl font-semibold text-brand-navy">Dashboard</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Produk", counts.products],
          ["Kategori", counts.categories],
          ["Variant", counts.variants],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-brand-slate">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-brand-navy">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-lg bg-brand-cream p-6">
        <p className="text-sm font-semibold">Produk paling banyak dilihat</p>
        <p className="mt-2 text-xl text-brand-navy">{topProduct?.name ?? "Belum ada interaksi"}</p>
      </div>
    </div>
  );
}
