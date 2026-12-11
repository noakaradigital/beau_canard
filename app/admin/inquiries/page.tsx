import { AdminDataTable } from "@/components/admin/data-table";
import { TableCell, TableRow } from "@/components/ui/table";
import { ADMIN_PAGE_SIZE, formatAdminDate, parsePage, sanitizeSearch } from "@/lib/admin/table";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/admin/date-time";
import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/utils";

export const instant = false;

type InquiriesPageProps = {
  searchParams: Promise<{
    direction?: string;
    page?: string;
    q?: string;
    sort?: string;
  }>;
};

const inquiryBatchSize = 500;
const inquirySorts = ["name", "variant_views", "view_count", "created_at"] as const;

export default async function InquiriesPage({ searchParams }: InquiriesPageProps) {
  const params = await searchParams;
  const query = sanitizeSearch(params.q);
  const page = parsePage(params.page);
  const sort = inquirySorts.includes(params.sort as (typeof inquirySorts)[number])
    ? params.sort!
    : "created_at";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const supabase = await createClient();
  const inquirySelection =
    "product_id,variant_id,view_count,created_at,product:products!inner(name,slug),variant:product_variants(color_name,size)";
  const [firstBatchResult, settingsResult] = await Promise.all([
    supabase
      .from("inquiries")
      .select(inquirySelection)
      .order("id", { ascending: true })
      .range(0, inquiryBatchSize - 1),
    supabase.from("store_settings").select("timezone").eq("id", 1).maybeSingle(),
  ]);
  if (firstBatchResult.error) throw firstBatchResult.error;
  if (settingsResult.error) throw settingsResult.error;
  const timeZone = settingsResult.data?.timezone ?? DEFAULT_STORE_TIME_ZONE;

  const inquiryRecords = [...(firstBatchResult.data ?? [])];
  let offset = inquiryBatchSize;
  let lastBatchSize = firstBatchResult.data?.length ?? 0;
  while (lastBatchSize === inquiryBatchSize) {
    const { data, error } = await supabase
      .from("inquiries")
      .select(inquirySelection)
      .order("id", { ascending: true })
      .range(offset, offset + inquiryBatchSize - 1);
    if (error) throw error;
    const batch = data ?? [];
    inquiryRecords.push(...batch);
    lastBatchSize = batch.length;
    offset += inquiryBatchSize;
  }

  const products = new Map<
    string,
    {
      name: string;
      slug: string;
      totalViews: number;
      highestVariantViews: number;
      latestInquiryAt: string;
      variants: Map<string, { label: string; viewCount: number; isProductPage: boolean }>;
    }
  >();

  for (const inquiry of inquiryRecords) {
    const product = firstRelation(inquiry.product);
    if (!product) throw new Error("Produk untuk data minat tidak ditemukan.");
    const variant = firstRelation(inquiry.variant);
    const productAggregate = products.get(inquiry.product_id) ?? {
      name: product.name,
      slug: product.slug,
      totalViews: 0,
      highestVariantViews: 0,
      latestInquiryAt: inquiry.created_at ?? "",
      variants: new Map<
        string,
        { label: string; viewCount: number; isProductPage: boolean }
      >(),
    };
    const variantKey = inquiry.variant_id ?? "product-page";
    const variantAggregate = productAggregate.variants.get(variantKey) ?? {
      label: variant
        ? `${variant.color_name} / ${variant.size}`
        : inquiry.variant_id
          ? "Varian tidak tersedia"
          : "Halaman produk",
      viewCount: 0,
      isProductPage: inquiry.variant_id === null,
    };

    variantAggregate.viewCount += inquiry.view_count;
    productAggregate.totalViews += inquiry.view_count;
    if (!variantAggregate.isProductPage) {
      productAggregate.highestVariantViews = Math.max(
        productAggregate.highestVariantViews,
        variantAggregate.viewCount,
      );
    }
    if ((inquiry.created_at ?? "") > productAggregate.latestInquiryAt) {
      productAggregate.latestInquiryAt = inquiry.created_at ?? "";
    }
    productAggregate.variants.set(variantKey, variantAggregate);
    products.set(inquiry.product_id, productAggregate);
  }

  const normalizedQuery = query.toLocaleLowerCase("id");
  const groupedProducts = [...products.entries()]
    .map(([id, product]) => ({ id, ...product }))
    .filter((product) => {
      if (!normalizedQuery) return true;
      return (
        product.name.toLocaleLowerCase("id").includes(normalizedQuery) ||
        product.slug.toLocaleLowerCase("id").includes(normalizedQuery) ||
        [...product.variants.values()].some((variant) =>
          variant.label.toLocaleLowerCase("id").includes(normalizedQuery),
        )
      );
    })
    .sort((first, second) => {
      const comparison = sort === "name"
        ? first.name.localeCompare(second.name, "id", { sensitivity: "base" })
        : sort === "variant_views"
          ? first.highestVariantViews - second.highestVariantViews
          : sort === "view_count"
            ? first.totalViews - second.totalViews
            : first.latestInquiryAt.localeCompare(second.latestInquiryAt);
      return direction === "asc" ? comparison : -comparison;
    });

  const pageCount = Math.max(1, Math.ceil(groupedProducts.length / ADMIN_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleProducts = groupedProducts.slice(
    (currentPage - 1) * ADMIN_PAGE_SIZE,
    currentPage * ADMIN_PAGE_SIZE,
  );
  const rows = visibleProducts.map((product) => {
    const variantRows = [...product.variants.entries()].sort((first, second) => {
      if (first[1].isProductPage) return -1;
      if (second[1].isProductPage) return 1;
      return second[1].viewCount - first[1].viewCount
        || first[1].label.localeCompare(second[1].label, "id");
    });

    return (
      <TableRow key={product.id}>
        <TableCell>
          <p className="font-semibold text-brand-navy">{product.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{product.slug}</p>
        </TableCell>
        <TableCell>
          <ul className="min-w-52 space-y-2">
            {variantRows.map(([variantId, variant]) => (
              <li
                key={variantId}
                className="flex items-center justify-between gap-4 border-b border-border/70 pb-2 last:border-0 last:pb-0"
              >
                <span className="text-sm">{variant.label}</span>
                <span className="whitespace-nowrap text-sm font-semibold text-brand-navy">
                  {variant.viewCount.toLocaleString("id-ID")}
                </span>
              </li>
            ))}
          </ul>
        </TableCell>
        <TableCell className="whitespace-nowrap font-semibold text-brand-navy">
          {product.totalViews.toLocaleString("id-ID")}
        </TableCell>
        <TableCell className="whitespace-nowrap">{formatAdminDate(product.latestInquiryAt, timeZone)}</TableCell>
      </TableRow>
    );
  });

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">CMS katalog</p>
        <h1 className="mt-1 text-3xl font-semibold text-brand-navy sm:text-4xl">Minat pengunjung</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Jumlah view katalog dikelompokkan per produk, lalu dirinci berdasarkan varian.
        </p>
      </header>
      <AdminDataTable
        basePath="/admin/inquiries"
        columns={[
          { label: "Produk", sortKey: "name" },
          { label: "View per varian", sortKey: "variant_views" },
          { label: "Total view", sortKey: "view_count" },
          { label: "Minat terakhir", sortKey: "created_at" },
        ]}
        direction={direction}
        page={currentPage}
        pageSize={ADMIN_PAGE_SIZE}
        query={query}
        rows={rows}
        sort={sort}
        total={groupedProducts.length}
      />
    </div>
  );
}
