import Link from "next/link";
import type { ReactNode } from "react";
import { Paper } from "@/components/paper";

export function PublicCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="arena-auth mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 font-semibold text-paper">
        CodeArena
      </Link>
      <Paper>
        <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
        {children}
      </Paper>
    </main>
  );
}
