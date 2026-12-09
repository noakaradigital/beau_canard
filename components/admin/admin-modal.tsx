"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

type AdminModalProps = {
  children: React.ReactNode;
  closeHref: string;
  title: string;
};

export function AdminModal({ children, closeHref, title }: AdminModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.paddingRight = previousBodyPaddingRight;
    };
  }, []);

  function closeModal() {
    router.replace(closeHref, { scroll: false });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 m-0 flex h-dvh max-h-dvh w-screen max-w-none flex-col items-center overflow-y-auto border-0 bg-transparent p-3 backdrop:bg-black/55 sm:p-6"
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div className="my-auto w-full max-w-4xl shrink-0 rounded-xl border border-brand-soft-blue/70 bg-background shadow-2xl">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
          <h2 id="admin-modal-title" className="text-xl font-semibold text-brand-navy sm:text-2xl">
            {title}
          </h2>
          <Link
            href={closeHref}
            aria-label="Tutup dialog"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-brand-slate transition-colors hover:bg-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-5" />
          </Link>
        </header>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </dialog>
  );
}
