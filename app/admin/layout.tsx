import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/auth/login");

  const userId = claims.claims.sub as string;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (profile?.role !== "admin") redirect("/");

  return (
    <main className="container py-10">
      <nav className="mb-8 flex flex-wrap items-center gap-2 rounded-lg bg-brand-navy p-2 text-sm text-white">
        <Link className="rounded-md px-4 py-2 hover:bg-white/10" href="/admin">Dashboard</Link>
        <Link className="rounded-md px-4 py-2 hover:bg-white/10" href="/admin/categories">Kategori</Link>
        <Link className="rounded-md px-4 py-2 hover:bg-white/10" href="/admin/products">Produk</Link>
      </nav>
      {children}
    </main>
  );
}
