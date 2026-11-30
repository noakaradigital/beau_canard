import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CtaButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: "sage" | "blue" | "navy";
  className?: string;
};

const variants = {
  sage: "bg-brand-sage text-white hover:bg-brand-sage/90",
  blue: "bg-brand-soft-blue text-brand-navy hover:bg-brand-soft-blue/90",
  navy: "bg-brand-navy text-white hover:bg-brand-slate",
};

export function CtaButton({
  href,
  children,
  variant = "navy",
  className,
}: CtaButtonProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-3",
        "font-body text-sm font-semibold shadow-soft transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        variants[variant],
        className,
      )}
    >
      {children}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}