import { StockTransactionsPage } from "@/components/admin/stock-transactions-page";

export const instant = false;

export default function OutboundPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  return <StockTransactionsPage type="outbound" searchParams={searchParams} />;
}
