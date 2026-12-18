"use client";

import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export function PrivacyDialog({ trigger, title, body }: { trigger: string; title: string; body: string }) {
  return (
    <Dialog>
      <DialogTrigger className="link-underline min-h-9 font-mono font-medium text-[0.8125rem] text-muted transition-colors hover:text-foreground">
        {trigger}
      </DialogTrigger>
      <DialogContent title={title}>
        <p className="text-sm leading-relaxed text-muted">{body}</p>
      </DialogContent>
    </Dialog>
  );
}
