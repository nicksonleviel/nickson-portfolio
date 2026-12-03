"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

/** Ends the server session (revoking it with Firebase), then returns to the login page. */
export function SignOutButton({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      onDone?.();
      router.replace("/admin/login");
      // Drops cached admin pages so nothing from the old session can be shown.
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="flex min-h-10 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-muted transition-colors hover:bg-elevated/60 hover:text-foreground disabled:opacity-60"
    >
      <LogOut className="size-4 shrink-0" aria-hidden />
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
