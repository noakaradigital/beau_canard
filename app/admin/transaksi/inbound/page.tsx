import { StockTransactionsPage } from "@/components/admin/stock-transactions-page";

export const instant = false;

export default function InboundPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  return <StockTransactionsPage type="inbound" searchParams={searchParams} />;
}
