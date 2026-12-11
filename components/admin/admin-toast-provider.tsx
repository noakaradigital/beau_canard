"use client";

import { Suspense, createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

type ToastKind = "success" | "error" | "warning";
type ToastMessage = { id: number; kind: ToastKind; message: string };
type DeferredToast = ToastMessage & { pathname: string; search: string };
type ToastContextValue = {
  showToast: (kind: ToastKind, message: string) => void;
  showToastAfterNavigation: (href: string, kind: ToastKind, message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [deferredToast, setDeferredToast] = useState<DeferredToast | null>(null);
  const showToast = useCallback((kind: ToastKind, message: string) => {
    const displayMessage = typeof message === "string" ? message.trim() : "";
    const fallbackMessage = kind === "success"
      ? "Berhasil disimpan."
      : kind === "warning"
        ? "Data berhasil diproses dengan peringatan."
        : "Terjadi kesalahan. Silakan coba lagi.";
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, {
      id,
      kind,
      message: displayMessage || fallbackMessage,
    }]);
    window.setTimeout(
      () => setToasts((current) => current.filter((toast) => toast.id !== id)),
      6000,
    );
  }, []);
  const showToastAfterNavigation = useCallback((href: string, kind: ToastKind, message: string) => {
    const target = new URL(href, "http://local.invalid");
    setDeferredToast({
      id: Date.now() + Math.random(),
      kind,
      message,
      pathname: target.pathname,
      search: target.search,
    });
  }, []);
  const completeNavigationToast = useCallback((toast: DeferredToast) => {
    showToast(toast.kind, toast.message);
    setDeferredToast((current) => current?.id === toast.id ? null : current);
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showToastAfterNavigation }}>
      {children}
      <Suspense fallback={null}>
        <NavigationToastWatcher pendingToast={deferredToast} onMatch={completeNavigationToast} />
      </Suspense>
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed right-4 top-4 z-[130] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      >
        {toasts.map((toast) => {
          const Icon = toast.kind === "success" ? CheckCircle2 : AlertTriangle;
          const accent = toast.kind === "success"
            ? "border-l-brand-sage"
            : toast.kind === "warning"
              ? "border-l-brand-gold"
              : "border-l-brand-plum";
          const iconColor = toast.kind === "success"
            ? "text-brand-sage"
            : toast.kind === "warning"
              ? "text-brand-gold"
              : "text-brand-plum";

          return (
            <div
              key={toast.id}
              role={toast.kind === "error" ? "alert" : "status"}
              className={`flex min-w-0 items-start gap-3 rounded-xl border border-brand-slate/25 border-l-4 ${accent} bg-brand-cream px-4 py-3 text-sm text-brand-navy shadow-lg`}
            >
              <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${iconColor}`} />
              <p className="min-w-0 flex-1 break-words leading-5 text-brand-navy">{toast.message}</p>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
                className="shrink-0 rounded p-0.5 text-brand-navy/70 hover:bg-white/70 hover:text-brand-navy"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

function NavigationToastWatcher({
  pendingToast,
  onMatch,
}: {
  pendingToast: DeferredToast | null;
  onMatch: (toast: DeferredToast) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  useEffect(() => {
    if (
      pendingToast &&
      pathname === pendingToast.pathname &&
      search === pendingToast.search.replace(/^\?/, "")
    ) {
      onMatch(pendingToast);
    }
  }, [onMatch, pathname, pendingToast, search]);

  return null;
}

export function useAdminToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useAdminToast harus digunakan di dalam AdminToastProvider.");
  return context.showToast;
}

export function useAdminToastAfterNavigation() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useAdminToastAfterNavigation harus digunakan di dalam AdminToastProvider.");
  return context.showToastAfterNavigation;
}
