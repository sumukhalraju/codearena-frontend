"use client";

import { useParams } from "next/navigation";
import { Shell } from "@/components/shell";
import { ResultScreen } from "@/features/result/result-screen";

export default function ResultPage() {
  const params = useParams();
  const raw = params.id;
  const matchId = typeof raw === "string" ? raw : "";
  return (
    <Shell>
      <ResultScreen matchId={matchId} />
    </Shell>
  );
}
