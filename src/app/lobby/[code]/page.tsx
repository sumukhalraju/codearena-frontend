"use client";

import { useParams } from "next/navigation";
import { Shell } from "@/components/shell";
import { LobbyScreen } from "@/features/lobby/lobby-screen";

export default function LobbyPage() {
  const params = useParams();
  const raw = params.code;
  const code = typeof raw === "string" ? raw : "";
  return (
    <Shell>
      <LobbyScreen code={code} />
    </Shell>
  );
}
