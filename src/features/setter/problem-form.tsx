"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { controlClass, Field } from "@/components/field";
import { formatApiError } from "@/lib/api/client";
import {
  createProblem,
  getReferenceRun,
  publishProblem,
  startReferenceRun,
  unpublishProblem,
  updateProblem,
  type ProblemDraftBody,
} from "@/lib/api/endpoints";
import type { Difficulty, Language, Problem, RoundType, SubmissionDetail } from "@/lib/api/schemas";
import { DIFFICULTIES, isChoiceRound, LANGUAGES, ROUND_TYPES } from "@/lib/labels";
import { sleep } from "@/lib/sleep";

type TestRow = { input: string; expectedOutput: string };

type Draft = {
  slug: string;
  language: Language;
  difficulty: Difficulty;
  roundType: RoundType;
  title: string;
  promptMd: string;
  starterCode: string;
  explanationMd: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  timeLimitMs: string;
  memoryLimitKb: string;
  samples: TestRow[];
  hidden: TestRow[];
  referenceSource: string;
};

function emptyDraft(): Draft {
  return {
    slug: "",
    language: "python",
    difficulty: "easy",
    roundType: "syntax",
    title: "",
    promptMd: "",
    starterCode: "",
    explanationMd: "",
    options: [
      { id: "a", text: "" },
      { id: "b", text: "" },
      { id: "c", text: "" },
      { id: "d", text: "" },
    ],
    correctOptionId: "a",
    timeLimitMs: "2000",
    memoryLimitKb: "131072",
    samples: [{ input: "", expectedOutput: "" }],
    hidden: [
      { input: "", expectedOutput: "" },
      { input: "", expectedOutput: "" },
      { input: "", expectedOutput: "" },
    ],
    referenceSource: "",
  };
}

export function draftFromProblem(problem: Problem): Draft {
  const base = emptyDraft();
  const options = problem.options.length > 0 ? problem.options.slice(0, 4) : base.options;
  while (options.length < 4) {
    const id = ["a", "b", "c", "d"][options.length] ?? `o${options.length}`;
    options.push({ id, text: "" });
  }
  return {
    ...base,
    slug: problem.slug,
    language: problem.language,
    difficulty: problem.difficulty,
    roundType: problem.roundType,
    title: problem.title,
    promptMd: problem.promptMd,
    starterCode: problem.starterCode ?? "",
    explanationMd: problem.explanationMd,
    options,
    correctOptionId: problem.correctOptionId ?? options[0]?.id ?? "a",
    timeLimitMs: problem.timeLimitMs != null ? String(problem.timeLimitMs) : base.timeLimitMs,
    memoryLimitKb: problem.memoryLimitKb != null ? String(problem.memoryLimitKb) : base.memoryLimitKb,
    samples: problem.samples.length > 0 ? problem.samples : base.samples,
    hidden: problem.hidden.length > 0 ? problem.hidden : base.hidden,
  };
}

function toBody(draft: Draft): ProblemDraftBody {
  const choice = isChoiceRound(draft.roundType);
  const body: ProblemDraftBody = {
    slug: draft.slug.trim(),
    language: draft.language,
    difficulty: draft.difficulty,
    roundType: draft.roundType,
    title: draft.title.trim(),
    promptMd: draft.promptMd,
    explanationMd: draft.explanationMd,
    starterCode: draft.starterCode,
  };
  if (choice) {
    body.options = draft.options;
    body.correctOptionId = draft.correctOptionId;
  } else {
    const timeLimitMs = Number(draft.timeLimitMs);
    const memoryLimitKb = Number(draft.memoryLimitKb);
    if (Number.isFinite(timeLimitMs)) body.timeLimitMs = timeLimitMs;
    if (Number.isFinite(memoryLimitKb)) body.memoryLimitKb = memoryLimitKb;
    body.samples = draft.samples;
    body.hidden = draft.hidden;
  }
  return body;
}

export function ProblemForm({
  problemId,
  initial,
  initiallyPublished,
  referencePassedAt,
}: {
  problemId: string | null;
  initial: Draft;
  initiallyPublished: boolean;
  referencePassedAt: string | null;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [published, setPublished] = useState(initiallyPublished);
  const [referenceAccepted, setReferenceAccepted] = useState(referencePassedAt != null);
  const [referenceDetail, setReferenceDetail] = useState<SubmissionDetail | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const choice = isChoiceRound(draft.roundType);

  const canPublish = useMemo(() => {
    if (!problemId) return false;
    if (draft.starterCode.trim().length === 0) return false;
    if (choice) {
      const filled = draft.options.filter((option) => option.text.trim().length > 0);
      return filled.length === 4 && draft.options.some((option) => option.id === draft.correctOptionId && option.text.trim());
    }
    return referenceAccepted;
  }, [choice, draft, problemId, referenceAccepted]);

  function update(patch: Partial<Draft>): void {
    setDraft((current) => ({ ...current, ...patch }));
    setReferenceAccepted(false);
  }

  async function save(): Promise<void> {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const body = toBody(draft);
      if (problemId) {
        const saved = await updateProblem(problemId, body);
        setPublished(saved.isPublished);
        setMessage("Saved.");
      } else {
        const created = await createProblem(body);
        router.push(`/setter/problems/${created.id}`);
      }
    } catch (reason: unknown) {
      setError(formatApiError(reason));
    } finally {
      setPending(false);
    }
  }

  async function runReference(): Promise<void> {
    if (!problemId) return;
    setPending(true);
    setError(null);
    setReferenceAccepted(false);
    try {
      const queued = await startReferenceRun(problemId, draft.referenceSource);
      for (let attempt = 0; attempt < 20; attempt += 1) {
        await sleep(1000);
        const detail = await getReferenceRun(queued.runId);
        setReferenceDetail(detail);
        if (detail.status !== "queued" && detail.status !== "running") {
          setReferenceAccepted(detail.verdict === "accepted");
          break;
        }
      }
    } catch (reason: unknown) {
      setError(formatApiError(reason));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) void save();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Slug">
          <input className={controlClass} value={draft.slug} onChange={(event) => update({ slug: event.target.value })} required />
        </Field>
        <Field label="Title">
          <input className={controlClass} value={draft.title} onChange={(event) => update({ title: event.target.value })} required />
        </Field>
        <Field label="Language">
          <select
            className={controlClass}
            value={draft.language}
            onChange={(event) => update({ language: event.target.value as Language })}
          >
            {LANGUAGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Difficulty">
          <select
            className={controlClass}
            value={draft.difficulty}
            onChange={(event) => update({ difficulty: event.target.value as Difficulty })}
          >
            {DIFFICULTIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Round">
          <select
            className={controlClass}
            value={draft.roundType}
            onChange={(event) => update({ roundType: event.target.value as RoundType })}
          >
            {ROUND_TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Prompt">
        <textarea className={`${controlClass} min-h-28 font-mono`} value={draft.promptMd} onChange={(event) => update({ promptMd: event.target.value })} />
      </Field>
      <Field label="Starter code">
        <textarea className={`${controlClass} min-h-28 font-mono`} value={draft.starterCode} onChange={(event) => update({ starterCode: event.target.value })} />
      </Field>
      <Field label="Explanation">
        <textarea className={`${controlClass} min-h-20`} value={draft.explanationMd} onChange={(event) => update({ explanationMd: event.target.value })} />
      </Field>
      {choice ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Options</legend>
          {draft.options.map((option, index) => (
            <label key={option.id} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                checked={draft.correctOptionId === option.id}
                onChange={() => update({ correctOptionId: option.id })}
              />
              <span className="font-mono text-xs">{option.id}</span>
              <input
                className={controlClass}
                value={option.text}
                onChange={(event) => {
                  const options = draft.options.slice();
                  const current = options[index];
                  if (!current) return;
                  options[index] = { id: current.id, text: event.target.value };
                  update({ options });
                }}
              />
            </label>
          ))}
        </fieldset>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Time limit ms">
              <input className={controlClass} value={draft.timeLimitMs} onChange={(event) => update({ timeLimitMs: event.target.value })} />
            </Field>
            <Field label="Memory limit KB">
              <input className={controlClass} value={draft.memoryLimitKb} onChange={(event) => update({ memoryLimitKb: event.target.value })} />
            </Field>
          </div>
          <TestList
            label="Sample tests"
            rows={draft.samples}
            onChange={(samples) => update({ samples })}
          />
          <TestList label="Hidden tests" rows={draft.hidden} onChange={(hidden) => update({ hidden })} />
          {problemId ? (
            <div className="space-y-2">
              <Field label="Reference solution">
                <textarea
                  className={`${controlClass} min-h-28 font-mono`}
                  value={draft.referenceSource}
                  onChange={(event) => update({ referenceSource: event.target.value })}
                />
              </Field>
              <Button type="button" variant="secondary" disabled={pending || draft.referenceSource.trim().length === 0} onClick={() => void runReference()}>
                Run reference
              </Button>
              {referenceDetail ? (
                <p className="font-mono text-xs">
                  {referenceDetail.status}
                  {referenceDetail.verdict ? ` · ${referenceDetail.verdict}` : ""}
                  {referenceDetail.testsTotal != null ? ` · ${referenceDetail.testsPassed ?? 0}/${referenceDetail.testsTotal}` : ""}
                </p>
              ) : null}
              {referenceDetail?.compileStderr ? (
                <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-[#1c1915] p-3 font-mono text-xs text-paper">{referenceDetail.compileStderr}</pre>
              ) : null}
            </div>
          ) : null}
        </>
      )}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {message ? <p className="text-sm">{message}</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {problemId ? "Save" : "Create"}
        </Button>
        {problemId ? (
          <Button
            type="button"
            disabled={pending || !canPublish}
            onClick={() => {
              setPending(true);
              setError(null);
              void publishProblem(problemId)
                .then((saved) => {
                  setPublished(saved.isPublished);
                  setMessage("Published.");
                })
                .catch((reason: unknown) => setError(formatApiError(reason)))
                .finally(() => setPending(false));
            }}
          >
            Publish
          </Button>
        ) : null}
        {problemId && published ? (
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => {
              setPending(true);
              void unpublishProblem(problemId)
                .then((saved) => {
                  setPublished(saved.isPublished);
                  setMessage("Unpublished.");
                })
                .catch((reason: unknown) => setError(formatApiError(reason)))
                .finally(() => setPending(false));
            }}
          >
            Unpublish
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function TestList({ label, rows, onChange }: { label: string; rows: TestRow[]; onChange: (rows: TestRow[]) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      {rows.map((row, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-2">
          <textarea
            className={`${controlClass} min-h-16 font-mono`}
            aria-label={`${label} ${index + 1} input`}
            value={row.input}
            onChange={(event) => {
              const next = rows.slice();
              const current = next[index];
              if (!current) return;
              next[index] = { input: event.target.value, expectedOutput: current.expectedOutput };
              onChange(next);
            }}
          />
          <textarea
            className={`${controlClass} min-h-16 font-mono`}
            aria-label={`${label} ${index + 1} expected output`}
            value={row.expectedOutput}
            onChange={(event) => {
              const next = rows.slice();
              const current = next[index];
              if (!current) return;
              next[index] = { input: current.input, expectedOutput: event.target.value };
              onChange(next);
            }}
          />
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => onChange([...rows, { input: "", expectedOutput: "" }])}>
        Add test
      </Button>
    </fieldset>
  );
}

export function emptyProblemDraft(): Draft {
  return emptyDraft();
}
