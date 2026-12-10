import { redirect } from "next/navigation";

export const instant = false;

export default function StockTransactionsRedirect() {
  redirect("/admin/transaksi/inbound");
}
