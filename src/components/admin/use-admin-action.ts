"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";

/**
 * Runs a server action with consistent pending state, toasts and a router
 * refresh so server-rendered admin data stays current.
 */
export function useAdminAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(
      fn: () => Promise<ActionResult<T>>,
      opts: {
        success?: string;
        refresh?: boolean;
        onSuccess?: (data: T) => void;
        onError?: (r: Extract<ActionResult<T>, { ok: false }>) => void;
      } = {},
    ) => {
      startTransition(async () => {
        try {
          const r = await fn();
          if (r.ok) {
            if (opts.success !== "") toast.success(opts.success ?? "Saved to draft");
            opts.onSuccess?.(r.data);
            if (opts.refresh !== false) router.refresh();
          } else {
            toast.error(r.error);
            opts.onError?.(r);
          }
        } catch {
          toast.error("Request failed. Check your connection and try again.");
        }
      });
    },
    [router],
  );

  return { run, pending };
}
