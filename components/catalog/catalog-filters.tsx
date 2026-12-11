"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/format";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { CurrencyInput } from "@/components/ui/currency-input";

type CatalogFiltersProps = {
  category?: string;
  search?: string;
  stock?: string;
  minPrice?: number;
  maxPrice?: number;
  sort: string;
  resultCount: number;
};

function getCatalogUrl({
  category,
  search,
  stock,
  minPrice,
  maxPrice,
  sort,
}: CatalogFiltersProps): string {
  const params = new URLSearchParams();
  if (category) params.set("kategori", category);
  if (search) params.set("q", search);
  if (stock) params.set("stok", stock);
  if (minPrice !== undefined) params.set("min_price", String(minPrice));
  if (maxPrice !== undefined) params.set("max_price", String(maxPrice));
  if (sort !== "latest") params.set("sort", sort);
  const query = params.toString();
  return query ? `/katalog?${query}` : "/katalog";
}

function parsePrice(value: string) {
  if (!value.trim()) return undefined;
  const price = Number(value);
  return Number.isSafeInteger(price) && price >= 0 ? price : undefined;
}

export function CatalogFilters({
  category,
  search,
  stock,
  minPrice,
  maxPrice,
  sort,
  resultCount,
}: CatalogFiltersProps) {
  const router = useRouter();
  const dirtyFields = useRef({ search: false, minPrice: false, maxPrice: false });
  const [searchValue, setSearchValue] = useState(search ?? "");
  const [minPriceValue, setMinPriceValue] = useState(
    minPrice === undefined ? "" : String(minPrice),
  );
  const [maxPriceValue, setMaxPriceValue] = useState(
    maxPrice === undefined ? "" : String(maxPrice),
  );

  useEffect(() => {
    if (dirtyFields.current.search) {
      if (searchValue.trim() === (search ?? "")) dirtyFields.current.search = false;
    } else {
      setSearchValue(search ?? "");
    }

    const currentMinPrice = parsePrice(minPriceValue);
    if (dirtyFields.current.minPrice) {
      if (currentMinPrice === minPrice) dirtyFields.current.minPrice = false;
    } else {
      setMinPriceValue(minPrice === undefined ? "" : String(minPrice));
    }

    const currentMaxPrice = parsePrice(maxPriceValue);
    if (dirtyFields.current.maxPrice) {
      if (currentMaxPrice === maxPrice) dirtyFields.current.maxPrice = false;
    } else {
      setMaxPriceValue(maxPrice === undefined ? "" : String(maxPrice));
    }
  }, [maxPrice, maxPriceValue, minPrice, minPriceValue, search, searchValue]);

  useEffect(() => {
    const normalizedSearch = searchValue.trim();
    const nextMinPrice = parsePrice(minPriceValue);
    const nextMaxPrice = parsePrice(maxPriceValue);
    const hasInvalidPrice =
      (minPriceValue.trim() !== "" && nextMinPrice === undefined) ||
      (maxPriceValue.trim() !== "" && nextMaxPrice === undefined);
    if (
      hasInvalidPrice ||
      (nextMinPrice !== undefined &&
        nextMaxPrice !== undefined &&
        nextMinPrice > nextMaxPrice)
    ) {
      return;
    }

    const changed =
      normalizedSearch !== (search ?? "") ||
      nextMinPrice !== minPrice ||
      nextMaxPrice !== maxPrice;
    if (!changed) return;

    const timeout = window.setTimeout(() => {
      router.replace(
        getCatalogUrl({
          category,
          search: normalizedSearch,
          stock,
          minPrice: nextMinPrice,
          maxPrice: nextMaxPrice,
          sort,
          resultCount,
        }),
        { scroll: false },
      );
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [
    category,
    maxPrice,
    maxPriceValue,
    minPrice,
    minPriceValue,
    resultCount,
    router,
    search,
    searchValue,
    sort,
    stock,
  ]);

  function updateFilters(nextStock: string, nextSort: string) {
    const nextMinPrice = parsePrice(minPriceValue);
    const nextMaxPrice = parsePrice(maxPriceValue);
    const hasValidRange =
      nextMinPrice === undefined ||
      nextMaxPrice === undefined ||
      nextMinPrice <= nextMaxPrice;

    router.push(
      getCatalogUrl({
        category,
        search: searchValue.trim(),
        stock: nextStock,
        minPrice: hasValidRange ? nextMinPrice : undefined,
        maxPrice: hasValidRange ? nextMaxPrice : undefined,
        sort: nextSort,
        resultCount,
      }),
      { scroll: false },
    );
  }

  const minPriceNumber = parsePrice(minPriceValue);
  const maxPriceNumber = parsePrice(maxPriceValue);
  const priceRangeSummary =
    minPriceNumber !== undefined || maxPriceNumber !== undefined
      ? `${minPriceNumber === undefined ? "Tanpa batas bawah" : formatPrice(minPriceNumber)} – ${maxPriceNumber === undefined ? "Tanpa batas atas" : formatPrice(maxPriceNumber)}`
      : "Semua rentang harga";

  return (
    <div className="mt-8 space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <input
          type="search"
          value={searchValue}
          onChange={(event) => {
            dirtyFields.current.search = true;
            setSearchValue(event.target.value);
          }}
          placeholder="Cari nama produk"
          aria-label="Cari nama produk"
          className="h-11 min-w-0 rounded-full border border-border bg-card px-5 text-brand-navy placeholder:text-brand-slate/70 outline-none focus:ring-2 focus:ring-brand-cornflower-blue/45"
        />
        <SearchableSelect
          ariaLabel="Filter status stok"
          placeholder="Semua status stok"
          searchPlaceholder="Cari status stok..."
          value={stock ?? ""}
          onValueChange={(value) => updateFilters(value, sort)}
          className="sm:w-auto sm:min-w-48"
          triggerClassName="h-11 rounded-full border-border bg-card px-5 text-sm text-brand-navy outline-none focus-visible:ring-2 focus-visible:ring-brand-cornflower-blue/45"
          options={[
            { value: "", label: "Semua status stok" },
            { value: "ready", label: "Ready Stock" },
            { value: "preorder", label: "Pre-Order" },
          ]}
        />
      </div>

      <details open className="group overflow-hidden rounded-xl border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-sm font-semibold text-brand-navy">Atur rentang harga</span>
            <span className="mt-1 block text-xs text-brand-slate">
              Sesuaikan dengan anggaran belanjamu
            </span>
          </span>
          <span className="shrink-0 text-right text-xs font-semibold text-brand-navy">
            {priceRangeSummary}
          </span>
        </summary>
        <div className="grid gap-4 border-t border-border bg-muted/50 px-4 py-4 sm:grid-cols-2">
          <label className="grid gap-2 text-xs font-semibold text-brand-navy">
            Harga minimum
            <CurrencyInput
              value={minPriceValue}
              onValueChange={(value) => {
                dirtyFields.current.minPrice = true;
                setMinPriceValue(value);
              }}
              placeholder="Tanpa batas minimum"
              className="h-10 rounded-full border border-border bg-card px-4 text-sm font-normal text-brand-navy outline-none focus:ring-2 focus:ring-brand-cornflower-blue/45"
            />
          </label>
          <label className="grid gap-2 text-xs font-semibold text-brand-navy">
            Harga maksimum
            <CurrencyInput
              value={maxPriceValue}
              onValueChange={(value) => {
                dirtyFields.current.maxPrice = true;
                setMaxPriceValue(value);
              }}
              placeholder="Tanpa batas maksimum"
              className="h-10 rounded-full border border-border bg-card px-4 text-sm font-normal text-brand-navy outline-none focus:ring-2 focus:ring-brand-cornflower-blue/45"
            />
          </label>
        </div>
      </details>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-brand-slate">
          {resultCount.toLocaleString("id-ID")} produk sesuai pilihan
        </p>
        <div className="flex items-center gap-3 text-sm text-brand-slate">
          <span>Urutkan</span>
          <SearchableSelect
            ariaLabel="Urutkan produk"
            placeholder="Pilih urutan"
            searchPlaceholder="Cari urutan..."
            value={sort}
            onValueChange={(value) => updateFilters(stock ?? "", value)}
            className="min-w-[155px]"
            triggerClassName="h-10 rounded-full border-border bg-card px-4 text-sm text-brand-navy outline-none focus-visible:ring-2 focus-visible:ring-brand-cornflower-blue/45"
            options={[
              { value: "latest", label: "Terbaru" },
              { value: "price-asc", label: "Harga termurah" },
              { value: "price-desc", label: "Harga termahal" },
              { value: "name", label: "Nama A–Z" },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
