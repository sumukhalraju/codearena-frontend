"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Paper } from "@/components/paper";
import { ApiError, formatApiError } from "@/lib/api/client";
import { getProblem } from "@/lib/api/endpoints";
import { ProblemForm, draftFromProblem, emptyProblemDraft } from "./problem-form";

export function NewProblemScreen() {
  return (
    <Paper className="space-y-4">
      <h1 className="text-2xl font-semibold">New problem</h1>
      <ProblemForm problemId={null} initial={emptyProblemDraft()} initiallyPublished={false} referencePassedAt={null} />
    </Paper>
  );
}

export function EditProblemScreen({ problemId }: { problemId: string }) {
  const query = useQuery({
    queryKey: ["problem", problemId],
    queryFn: () => getProblem(problemId),
    retry: false,
  });
  if (query.error) {
    const code = query.error instanceof ApiError ? query.error.code : "";
    return (
      <Paper className="space-y-2">
        <h1 className="text-2xl font-semibold">Problem</h1>
        <p>{formatApiError(query.error)}</p>
        {code ? <p className="font-mono text-xs">{code}</p> : null}
        <Link href="/setter/problems" className="text-accent underline">
          Back
        </Link>
      </Paper>
    );
  }
  if (!query.data) return <p className="text-muted">Loading…</p>;
  return (
    <Paper className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Edit problem</h1>
        <Link href="/setter/problems" className="text-sm text-accent">
          All problems
        </Link>
      </div>
      <p className="text-sm text-[#5c574e]">{query.data.isPublished ? "Published" : "Unpublished"}</p>
      <ProblemForm
        key={query.data.id}
        problemId={query.data.id}
        initial={draftFromProblem(query.data)}
        initiallyPublished={query.data.isPublished}
        referencePassedAt={query.data.referencePassedAt}
      />
    </Paper>
  );
}
