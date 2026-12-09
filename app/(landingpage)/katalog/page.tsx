import { CatalogPage } from "@/components/catalog/catalog-page";

export const instant = false;

type CatalogRouteProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function CatalogRoute({ searchParams }: CatalogRouteProps) {
  return <CatalogPage searchParams={searchParams} />;
}
