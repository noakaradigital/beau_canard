import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function CategoriesPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("name");

  async function saveCategory(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const name = String(formData.get("name") ?? "").trim();
    const slug = String(formData.get("slug") ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    if (!name || !slug) return;
    await supabase.from("categories").insert({ name, slug });
    revalidatePath("/admin/categories");
  }

  async function deleteCategory(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const id = String(formData.get("id") ?? "");
    if (id) await supabase.from("categories").delete().eq("id", id);
    revalidatePath("/admin/categories");
  }

  return (
    <div>
      <h1 className="text-4xl font-semibold text-brand-navy">Kategori</h1>
      <form action={saveCategory} className="mt-6 flex max-w-xl gap-3">
        <input name="name" required placeholder="Nama kategori" className="h-11 min-w-0 flex-1 rounded-md border border-input px-3" />
        <button className="h-11 rounded-md bg-brand-navy px-5 text-sm font-semibold text-white">Tambah</button>
      </form>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr className="border-b text-left"><th className="py-3">Nama</th><th>Slug</th><th /></tr></thead>
          <tbody>
            {(categories ?? []).map((category) => (
              <tr key={category.id} className="border-b">
                <td className="py-3">{category.name}</td><td>{category.slug}</td>
                <td className="text-right">
                  <form action={deleteCategory}><input type="hidden" name="id" value={category.id} /><button className="text-destructive">Hapus</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
