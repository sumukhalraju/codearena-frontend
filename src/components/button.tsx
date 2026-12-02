import type { ReactNode } from "react";

export function buttonClass(variant: "primary" | "secondary" = "primary"): string {
  const base =
    "arena-button inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50";
  const tone = variant === "primary" ? "bg-accent text-[#1a120b]" : "border border-current bg-transparent";
  return `${base} ${tone}`;
}

type ButtonProps = {
  children: ReactNode;
  type?: "button" | "submit";
  variant?: "primary" | "secondary";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

export function Button({
  children,
  type = "button",
  variant = "primary",
  disabled = false,
  onClick,
  className = "",
}: ButtonProps) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${buttonClass(variant)} ${className}`}>
      {children}
    </button>
  );
}
