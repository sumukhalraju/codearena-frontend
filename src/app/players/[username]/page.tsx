"use client";

import { useParams } from "next/navigation";
import { Shell } from "@/components/shell";
import { ProfileScreen } from "@/features/profile/profile-screen";

export default function PlayerPage() {
  const params = useParams();
  const raw = params.username;
  const username = typeof raw === "string" ? raw : "";
  return (
    <Shell>
      <ProfileScreen username={username} />
    </Shell>
  );
}
