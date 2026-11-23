import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { MatchHistory } from "@/profile/MatchHistory";
import { ProfileHeader } from "@/profile/ProfileHeader";
import { fetchProfile } from "@/profile/server";

export const metadata: Metadata = { title: "Player" };

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = Number.isInteger(Number(id)) ? await fetchProfile(Number(id)) : null;
  if (!profile) {
    notFound();
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <ProfileHeader profile={profile} />
      <Card title="Recent games">
        <MatchHistory matches={profile.matches} />
      </Card>
    </div>
  );
}
