import type { Difficulty, Language } from "./api/schemas";

export const LANGUAGES: readonly { id: Language; label: string }[] = [
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
];

export const DIFFICULTIES: readonly { id: Difficulty; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

export const ROUND_TYPES = [
  { id: "syntax", label: "Find Syntax Error" },
  { id: "predict", label: "Predict Output" },
  { id: "logic", label: "Find Logical Error" },
  { id: "fix", label: "Fix the Code" },
] as const;

export function languageLabel(id: string): string {
  return LANGUAGES.find((item) => item.id === id)?.label ?? id;
}

export function difficultyLabel(id: string): string {
  return DIFFICULTIES.find((item) => item.id === id)?.label ?? id;
}

export function monacoLanguage(id: string): string {
  if (id === "cpp") return "cpp";
  if (id === "c") return "c";
  if (id === "python") return "python";
  return "javascript";
}

export function isChoiceRound(roundType: string): boolean {
  return roundType === "predict" || roundType === "logic";
}
