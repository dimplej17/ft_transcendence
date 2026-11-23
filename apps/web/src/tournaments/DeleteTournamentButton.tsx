"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { deleteTournament } from "./api";

export function DeleteTournamentButton({ id, name }: { id: number; name: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!window.confirm(`Delete the tournament "${name}"?`)) return;
    setBusy(true);
    try {
      await deleteTournament(id);
      toast("Tournament deleted");
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not delete the tournament", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="ghost" className="px-3 py-1" disabled={busy} onClick={() => void remove()}>
      Delete
    </Button>
  );
}
