import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ProductsPage() {
  const supabase = await createClient();
  const [productsResult, categoriesResult] = await Promise.all([
    supabase.from("products").select("*, category:categories(name)").order("created_at", { ascending: false }),
    supabase.from("categories").select("id,name").order("name"),
  ]);

  async function saveProduct(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const name = String(formData.get("name") ?? "").trim();
    const slug = String(formData.get("slug") ?? "").trim();
    const categoryId = String(formData.get("category_id") ?? "");
    const basePrice = Number(formData.get("base_price"));
    if (!name || !slug || !Number.isFinite(basePrice)) return;

    const { error } = await supabase.from("products").insert({
      name,
      slug,
      category_id: categoryId || null,
      base_price: basePrice,
      description: String(formData.get("description") ?? "").trim() || null,
      material: String(formData.get("material") ?? "").trim() || null,
      size_chart_image: String(formData.get("size_chart_image") ?? "").trim() || null,
      is_active: formData.get("is_active") === "on",
    });
    if (!error) revalidatePath("/admin/products");
  }

  async function deleteProduct(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const id = String(formData.get("id") ?? "");
    if (id) await supabase.from("products").delete().eq("id", id);
    revalidatePath("/admin/products");
  }

  return (
    <div>
      <h1 className="text-4xl font-semibold text-brand-navy">Produk</h1>
      <form action={saveProduct} className="mt-6 grid max-w-3xl gap-3 rounded-lg border border-border bg-card p-5 md:grid-cols-2">
        <input name="name" required placeholder="Nama produk" className="h-11 rounded-md border border-input px-3" />
        <input name="slug" required placeholder="slug-produk" className="h-11 rounded-md border border-input px-3" />
        <select name="category_id" className="h-11 rounded-md border border-input px-3">
          <option value="">Tanpa kategori</option>
          {(categoriesResult.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <input name="base_price" required type="number" min="0" step="100" placeholder="Harga dasar" className="h-11 rounded-md border border-input px-3" />
        <textarea name="description" placeholder="Deskripsi" className="min-h-24 rounded-md border border-input px-3 py-2 md:col-span-2" />
        <input name="material" placeholder="Material" className="h-11 rounded-md border border-input px-3" />
        <input name="size_chart_image" placeholder="URL gambar size chart" className="h-11 rounded-md border border-input px-3" />
        <label className="flex items-center gap-2 text-sm"><input name="is_active" type="checkbox" defaultChecked /> Aktif</label>
        <button className="h-11 rounded-md bg-brand-navy px-5 text-sm font-semibold text-white md:justify-self-end">Tambah produk</button>
      </form>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr className="border-b text-left"><th className="py-3">Nama</th><th>Slug</th><th>Harga</th><th>Status</th><th /></tr></thead>
          <tbody>
            {(productsResult.data ?? []).map((product) => (
              <tr key={product.id} className="border-b">
                <td className="py-3 pr-4">{product.name}</td>
                <td className="pr-4">{product.slug}</td>
                <td className="pr-4">{new Intl.NumberFormat("id-ID").format(product.base_price)}</td>
                <td>{product.is_active ? "Aktif" : "Nonaktif"}</td>
                <td className="text-right">
                  <form action={deleteProduct}><input type="hidden" name="id" value={product.id} /><button className="text-destructive">Hapus</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
