"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

function messageFor(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
  if (code === "auth/network-request-failed") return "Network error. Check your connection and try again.";
  // One message for wrong email and wrong password: do not reveal which accounts exist.
  return "Email or password is incorrect.";
}

/**
 * Signs in with Firebase, then hands the short-lived ID token to the server,
 * which verifies it and sets the HttpOnly session cookie. The browser SDK
 * session is discarded straight away. Only the cookie is used afterwards.
 */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const auth = getClientAuth();
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await credential.user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      await signOut(auth);
      if (!res.ok) {
        setError(res.status === 403 ? "This account is not authorized." : "Sign-in failed. Try again.");
        setPassword("");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(messageFor(err));
      setPassword("");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-1" noValidate>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!error}
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!error}
        />
      </Field>
      {error && (
        <p role="alert" className="pb-2 text-[0.8125rem] text-accent-text">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending || !email.trim() || !password}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
