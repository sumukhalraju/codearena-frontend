import type { ReactNode } from "react";

export function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg bg-paper p-5 text-[#1c1915] ${className}`}>{children}</section>;
}
