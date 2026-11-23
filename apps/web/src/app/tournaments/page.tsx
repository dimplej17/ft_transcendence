import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/auth/server";
import { Card } from "@/components/ui/Card";
import { CreateTournamentForm } from "@/tournaments/CreateTournamentForm";
import { DeleteTournamentButton } from "@/tournaments/DeleteTournamentButton";
import { listTournaments } from "@/tournaments/server";

export const metadata: Metadata = { title: "Tournaments" };

export default async function TournamentsPage() {
  const [tournaments, user] = await Promise.all([listTournaments(), currentUser()]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">Tournaments</h1>
      <Card title="Open a tournament">
        {user ? (
          <CreateTournamentForm />
        ) : (
          <p>
            <Link href="/login?next=/tournaments" className="text-ink underline underline-offset-2">
              Log in
            </Link>{" "}
            to open one or take a seat.
          </p>
        )}
      </Card>
      <Card title="Running and open">
        {tournaments.length === 0 ? (
          <p>No tournaments yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {tournaments.map((tournament) => (
              <li
                key={tournament.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-edge py-2"
              >
                <Link href={`/tournaments/${tournament.id}`} className="text-ink hover:underline">
                  {tournament.name}
                </Link>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted">
                    {tournament.registered}/{tournament.size} · {tournament.status}
                  </span>
                  <Link
                    href={`/tournaments/${tournament.id}`}
                    className="rounded-md border border-edge bg-panel px-3 py-1 text-sm font-medium text-ink hover:border-muted"
                  >
                    Open
                  </Link>
                  {tournament.mine && tournament.status !== "running" && (
                    <DeleteTournamentButton id={tournament.id} name={tournament.name} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
