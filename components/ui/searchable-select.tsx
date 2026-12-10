"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SearchableSelectOption = {
  value: string;
  label: string;
};

type SearchableSelectProps = {
  name?: string;
  options: SearchableSelectOption[];
  defaultValue?: string;
  value?: string;
  placeholder: string;
  searchPlaceholder: string;
  ariaLabel: string;
  id?: string;
  required?: boolean;
  className?: string;
  triggerClassName?: string;
  onValueChange?: (value: string) => void;
  addNewLabel?: string;
  onAddNew?: () => void;
};

export function SearchableSelect({
  name,
  options,
  defaultValue = "",
  value: controlledValue,
  placeholder,
  searchPlaceholder,
  ariaLabel,
  id,
  required = false,
  className,
  triggerClassName,
  onValueChange,
  addNewLabel,
  onAddNew,
}: SearchableSelectProps) {
  const generatedId = useId();
  const listboxId = `${generatedId}-options`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLInputElement>(null);
  const [selectedValue, setSelectedValue] = useState(controlledValue ?? defaultValue);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const value = selectedValue;
  const selectedOption = options.find((option) => option.value === value);
  const filteredOptions = options.filter((option) =>
    option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );

  useEffect(() => {
    setSelectedValue(controlledValue ?? defaultValue);
  }, [controlledValue, defaultValue]);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function openOptions() {
    setQuery("");
    setOpen(true);
  }

  function chooseOption(option: SearchableSelectOption) {
    setSelectedValue(option.value);
    onValueChange?.(option.value);
    setQuery("");
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      <input
        ref={triggerRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-required={required || undefined}
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-autocomplete="none"
        readOnly
        value={selectedOption?.label ?? ""}
        placeholder={placeholder}
        onClick={() => (open ? setOpen(false) : openOptions())}
        onKeyDown={(event) => {
          if (["ArrowDown", "Enter", " "].includes(event.key)) {
            event.preventDefault();
            openOptions();
          }
          if (event.key === "Escape") setOpen(false);
        }}
        className={cn(
          "h-9 w-full cursor-pointer rounded-md border border-brand-slate/40 bg-card px-3 pr-9 text-sm text-brand-navy shadow-sm placeholder:text-brand-slate/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy/40",
          triggerClassName,
        )}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      {name && <input type="hidden" name={name} value={value} />}

      {open && (
        <div className="absolute left-0 top-full z-[70] mt-1 w-full min-w-56 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg">
          <div className="border-b border-border p-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                autoFocus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="pl-8"
              />
            </div>
          </div>
          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className="max-h-60 overflow-y-auto p-1"
          >
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={value === option.value}
                  onClick={() => chooseOption(option)}
                  className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                >
                  <span>{option.label}</span>
                  {value === option.value && (
                    <Check aria-hidden="true" className="size-4 shrink-0" />
                  )}
                </button>
              ))
            ) : (
              <p role="status" className="px-2 py-3 text-center text-sm text-muted-foreground">
                Tidak ada pilihan yang cocok.
              </p>
            )}
          </div>
          {addNewLabel && onAddNew && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setQuery("");
                onAddNew();
              }}
              className="w-full border-t border-border px-3 py-2.5 text-left text-sm font-semibold text-brand-navy hover:bg-brand-cream"
            >
              + {addNewLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
