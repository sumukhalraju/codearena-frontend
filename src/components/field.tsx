import type { ReactNode } from "react";

export const controlClass =
  "arena-control w-full rounded-md border border-black/15 bg-white px-3 py-2 text-[#1c1915] outline-none focus-visible:border-accent";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
    </label>
  );
}
