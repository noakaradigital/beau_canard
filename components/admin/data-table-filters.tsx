"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";

export type AdminTableFilterField = {
  name: string;
  placeholder: string;
  searchPlaceholder: string;
  ariaLabel: string;
  options: { value: string; label: string }[];
};

type DataTableFiltersProps = {
  basePath: string;
  query: string;
  sort: string;
  direction: "asc" | "desc";
  filters: Record<string, string>;
  fields: AdminTableFilterField[];
};

export function DataTableFilters({
  basePath,
  query,
  sort,
  direction,
  filters,
  fields,
}: DataTableFiltersProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(query);
  const [filterValues, setFilterValues] = useState(filters);

  useEffect(() => {
    setSearchValue(query);
  }, [query]);

  useEffect(() => {
    setFilterValues(filters);
  }, [filters]);

  const navigateWithFilters = useCallback(
    (nextQuery: string, nextFilters: Record<string, string>) => {
      const params = new URLSearchParams();
      const normalizedQuery = nextQuery.trim();
      if (normalizedQuery) params.set("q", normalizedQuery);
      for (const field of fields) {
        const value = nextFilters[field.name];
        if (value) params.set(field.name, value);
      }
      if (sort) params.set("sort", sort);
      params.set("direction", direction);
      const search = params.toString();
      router.replace(search ? `${basePath}?${search}` : basePath, { scroll: false });
    },
    [basePath, direction, fields, router, sort],
  );

  useEffect(() => {
    if (searchValue.trim() === query) return;
    const timeout = window.setTimeout(
      () => navigateWithFilters(searchValue, filterValues),
      350,
    );
    return () => window.clearTimeout(timeout);
  }, [filterValues, navigateWithFilters, query, searchValue]);

  function updateFilter(name: string, value: string) {
    const nextFilters = { ...filterValues, [name]: value };
    setFilterValues(nextFilters);
    navigateWithFilters(searchValue, nextFilters);
  }

  return (
    <div className="flex w-full flex-wrap gap-2 sm:items-center">
      <Input
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        placeholder="Cari data..."
        aria-label="Cari data"
        className="w-full sm:w-72"
      />
      {fields.map((field) => (
        <div key={field.name} className="w-full sm:w-56">
          <SearchableSelect
            ariaLabel={field.ariaLabel}
            placeholder={field.placeholder}
            searchPlaceholder={field.searchPlaceholder}
            options={field.options}
            value={filterValues[field.name] ?? ""}
            onValueChange={(value) => updateFilter(field.name, value)}
          />
        </div>
      ))}
    </div>
  );
}
