"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/banner";
import { DIFFICULTIES, LANGUAGES } from "@/lib/labels";
import type { Difficulty, Language } from "@/lib/api/schemas";

export function SetupForm({
  submitLabel,
  pending,
  error,
  onSubmit,
}: {
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: (language: Language, difficulty: Difficulty) => void;
}) {
  const [language, setLanguage] = useState<Language>("python");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) onSubmit(language, difficulty);
      }}
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Language</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {LANGUAGES.map((item) => (
            <label key={item.id} className="flex items-center gap-2 rounded-md border border-black/10 px-3 py-2">
              <input
                type="radio"
                name="language"
                value={item.id}
                checked={language === item.id}
                onChange={() => setLanguage(item.id)}
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Difficulty</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {DIFFICULTIES.map((item) => (
            <label key={item.id} className="flex items-center gap-2 rounded-md border border-black/10 px-3 py-2">
              <input
                type="radio"
                name="difficulty"
                value={item.id}
                checked={difficulty === item.id}
                onChange={() => setDifficulty(item.id)}
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <Button type="submit" disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
