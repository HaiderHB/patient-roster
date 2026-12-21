import type { ButtonHTMLAttributes } from "react";

const buttonBase =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md px-3.5 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60";

const buttonVariants = {
  primary: "bg-ink text-white hover:bg-ink/90",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-ground",
  ghost: "text-ink hover:bg-ink/5",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariants };

export function Button({ variant = "secondary", className = "", ...props }: ButtonProps) {
  return <button type="button" {...props} className={`${buttonBase} ${buttonVariants[variant]} ${className}`} />;
}

/** Shared look for text inputs and selects. The border turns red when aria-invalid is set. */
export const inputClass =
  "h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-[15px] placeholder:text-muted/60 aria-[invalid=true]:border-danger";
