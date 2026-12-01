import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [products, categories, variants, inquiries, inquiryCount] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("product_variants").select("*", { count: "exact", head: true }),
    supabase.from("inquiries").select("product_id,view_count"),
    supabase.from("inquiries").select("*", { count: "exact", head: true }),
  ]);
  if (products.error) throw products.error;
  if (categories.error) throw categories.error;
  if (variants.error) throw variants.error;
  if (inquiries.error) throw inquiries.error;
  if (inquiryCount.error) throw inquiryCount.error;
  const counts = {
    products: products.count ?? 0,
    categories: categories.count ?? 0,
    variants: variants.count ?? 0,
    inquiries: inquiryCount.count ?? 0,
  };

  const popular = new Map<string, number>();
  for (const row of inquiries.data) {
    popular.set(row.product_id, (popular.get(row.product_id) ?? 0) + row.view_count);
  }
  const topProductId = [...popular.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topProduct = topProductId
    ? await supabase.from("products").select("name").eq("id", topProductId).maybeSingle()
    : null;
  if (topProduct?.error) throw topProduct.error;

  return (
    <div>
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Beau Canard CMS</p>
        <h1 className="mt-1 text-4xl font-semibold text-brand-navy">Dashboard</h1>
      </header>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Produk", counts.products],
          ["Kategori", counts.categories],
          ["Variant", counts.variants],
          ["Catatan minat", counts.inquiries],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border border-brand-soft-blue/70 bg-card p-6 shadow-sm">
            <p className="text-sm text-brand-slate">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-brand-navy">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-5 rounded-xl bg-brand-cream p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold">Produk paling banyak dilihat</p>
          <p className="mt-2 text-xl text-brand-navy">{topProduct?.data?.name ?? "Belum ada interaksi"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild><Link href="/admin/products">Kelola produk</Link></Button>
          <Button asChild variant="outline"><Link href="/admin/categories">Kelola kategori</Link></Button>
          <Button asChild variant="outline"><Link href="/admin/inquiries">Lihat minat</Link></Button>
        </div>
      </div>
    </div>
  );
}
