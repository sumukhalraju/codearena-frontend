"use client";

import { useParams } from "next/navigation";
import { Shell } from "@/components/shell";
import { EditProblemScreen } from "@/features/setter/edit-screen";

export default function EditProblemPage() {
  const params = useParams();
  const raw = params.id;
  const problemId = typeof raw === "string" ? raw : "";
  return (
    <Shell>
      <EditProblemScreen problemId={problemId} />
    </Shell>
  );
}
