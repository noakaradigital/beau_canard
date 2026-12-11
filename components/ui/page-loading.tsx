import { LoadingIndicator } from "@/components/ui/loading-indicator";

export function PageLoading() {
  return (
    <div
      aria-busy="true"
      className="fixed inset-0 z-[120] grid place-items-center bg-brand-navy/20 px-4 backdrop-blur-[1px]"
    >
      <LoadingIndicator
        label="Memuat halaman..."
        className="rounded-full border border-brand-soft-blue/70 bg-brand-cream/90 px-5 py-3 text-sm font-medium text-brand-navy shadow-sm"
      />
    </div>
  );
}
