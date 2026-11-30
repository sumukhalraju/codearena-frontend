import type { ReactNode } from "react";

export function Banner({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-md border border-accent/60 bg-[#2a2118] px-3 py-2 text-sm text-paper">
      {children}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm text-[#9b1c1c]">
      {children}
    </p>
  );
}
