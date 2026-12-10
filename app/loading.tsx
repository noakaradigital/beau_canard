import { LoadingIndicator } from "@/components/ui/loading-indicator";

export default function Loading() {
  return (
    <main className="flex min-h-[50vh] flex-1 items-center justify-center px-6 py-16">
      <LoadingIndicator
        label="Memuat halaman..."
        className="rounded-full bg-brand-cream px-5 py-3 text-sm font-medium text-brand-navy shadow-sm"
      />
    </main>
  );
}
