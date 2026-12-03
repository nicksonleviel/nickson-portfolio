import { Suspense } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Sign in" };

async function LoginContent() {
  // 404 in production until Phase 2 wires Firebase Authentication.
  await requireAdmin();
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="glass-strong w-full max-w-sm rounded-xl p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full border border-[var(--glass-border)] bg-elevated">
            <Lock className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Admin sign in</h1>
            <p className="text-[0.8125rem] text-muted">Single administrator account</p>
          </div>
        </div>

        <form className="space-y-1" aria-describedby="login-note">
          <Field label="Email" htmlFor="email">
            <Input id="email" type="email" autoComplete="username" disabled placeholder="admin@example.com" />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input id="password" type="password" autoComplete="current-password" disabled />
          </Field>
          <Button type="submit" disabled className="w-full">
            Sign in
          </Button>
        </form>

        <p id="login-note" className="mt-5 rounded-lg border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--background)_50%,transparent)] p-3 text-[0.8125rem] leading-relaxed text-muted">
          Sign-in is disabled. Firebase Authentication is added in Phase 2. This form is the layout only and
          does not collect credentials. Prototype mode runs on a local dev server with no real authentication.
        </p>
        <Button asChild variant="secondary" className="mt-4 w-full">
          <Link href="/admin">Continue to the prototype dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <LoginContent />
    </Suspense>
  );
}
