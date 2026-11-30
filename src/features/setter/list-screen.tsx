"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { buttonClass } from "@/components/button";
import { Paper } from "@/components/paper";
import { formatApiError } from "@/lib/api/client";
import { listProblems } from "@/lib/api/endpoints";
import { difficultyLabel, languageLabel } from "@/lib/labels";

export function ProblemListScreen() {
  const query = useQuery({ queryKey: ["problems"], queryFn: listProblems });
  return (
    <Paper className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Problems</h1>
        <Link href="/setter/problems/new" className={buttonClass("primary")}>
          New problem
        </Link>
      </div>
      <p className="text-sm text-[#5c574e]">Published problems. Drafts stay on their edit page until they are published.</p>
      {query.isLoading ? <p>Loading…</p> : null}
      {query.error ? (
        <p>
          {formatApiError(query.error)}
          {query.error instanceof Error && "code" in query.error ? ` (${String((query.error as { code?: string }).code ?? "")})` : ""}
        </p>
      ) : null}
      {query.data && query.data.items.length === 0 ? <p>No published problems.</p> : null}
      <ul className="divide-y divide-black/10">
        {(query.data?.items ?? []).map((problem) => (
          <li key={problem.id} className="py-3">
            <Link href={`/setter/problems/${problem.id}`} className="font-medium underline">
              {problem.title}
            </Link>
            <p className="font-mono text-xs text-[#5c574e]">
              {problem.slug} · {languageLabel(problem.language)} · {difficultyLabel(problem.difficulty)} · {problem.roundType}
            </p>
          </li>
        ))}
      </ul>
    </Paper>
  );
}
