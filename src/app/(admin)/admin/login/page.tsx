import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getAuthState } from "@/lib/auth/admin";
import { missingFirebaseEnv } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/features/auth/login-form";

export const metadata = { title: "Sign in" };

const CLIENT_VARS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

function Card({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="glass-strong w-full max-w-sm rounded-xl p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full border border-[var(--glass-border)] bg-elevated">
            <Lock className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Admin sign in</h1>
            <p className="text-[0.8125rem] text-muted">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

async function LoginContent() {
  const state = await getAuthState();
  if (state === "authorized") redirect("/admin");

  if (state === "mock") {
    return (
      <Card subtitle="Prototype mode">
        <p className="rounded-lg border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--background)_50%,transparent)] p-3 text-[0.8125rem] leading-relaxed text-muted">
          This dev server runs on sample data (<code>CONTENT_SOURCE=mock</code>) and has no authentication. Unset the variable and restart to use
          Firebase sign-in.
        </p>
        <Button asChild className="mt-4 w-full">
          <Link href="/admin">Continue to the prototype dashboard</Link>
        </Button>
      </Card>
    );
  }

  if (state === "unconfigured") {
    // Production answers 404. Development explains what is missing (names only, never values).
    if (process.env.NODE_ENV === "production") notFound();
    const missing = [...missingFirebaseEnv(), ...CLIENT_VARS.filter((name) => !process.env[name]?.trim())];
    return (
      <Card subtitle="Configuration required">
        <p className="text-[0.8125rem] leading-relaxed text-muted">
          Firebase is not configured, so sign-in is unavailable. Add these variables to <code>.env.local</code> and restart the dev server:
        </p>
        <ul className="mt-3 space-y-1 font-mono text-xs text-foreground">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </Card>
    );
  }

  return (
    <Card subtitle="Single administrator account">
      <LoginForm />
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <LoginContent />
    </Suspense>
  );
}
