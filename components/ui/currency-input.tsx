"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type CurrencyInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange" | "name"
> & {
  name?: string;
  value?: string;
  defaultValue?: number | string | null;
  onValueChange?: (value: string) => void;
};

function normalizeValue(value: number | string | null | undefined) {
  return String(value ?? "").replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

function formatValue(value: string) {
  return value ? Number(value).toLocaleString("id-ID") : "";
}

function getCaretPosition(value: string, digitCount: number) {
  if (digitCount === 0) return 0;
  let digitsSeen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index])) {
      digitsSeen += 1;
      if (digitsSeen === digitCount) return index + 1;
    }
  }
  return value.length;
}

export function CurrencyInput({
  name,
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: CurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    normalizeValue(defaultValue),
  );
  const rawValue =
    value === undefined ? uncontrolledValue : normalizeValue(value);
  const displayValue = formatValue(rawValue);

  useLayoutEffect(() => {
    if (pendingCaret.current === null || !inputRef.current) return;
    const caret = getCaretPosition(displayValue, pendingCaret.current);
    inputRef.current.setSelectionRange(caret, caret);
    pendingCaret.current = null;
  }, [displayValue]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const currentValue = event.currentTarget.value;
    const cursorPosition = event.currentTarget.selectionStart ?? currentValue.length;
    const digitsBeforeCursor = currentValue
      .slice(0, cursorPosition)
      .replace(/\D/g, "").length;
    const nextValue = normalizeValue(currentValue);
    pendingCaret.current = digitsBeforeCursor;
    if (value === undefined) setUncontrolledValue(nextValue);
    onValueChange?.(nextValue);
  }

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-brand-slate"
      >
        Rp
      </span>
      <Input
        {...props}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        onChange={handleChange}
        data-field-name={name}
        className={cn(className, "pl-10 text-right tabular-nums")}
      />
      {name && <input type="hidden" name={name} value={rawValue} />}
    </div>
  );
}
