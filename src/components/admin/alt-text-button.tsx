"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { LocalizedText, MediaRef } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LocalizedInput } from "@/components/admin/localized-field";
import { updateMediaAltAction } from "@/features/media/actions";

/**
 * Describes a chosen image where it is used, so a fresh upload does not need a trip to the
 * media library. The description is saved with the content and with the library copy.
 */
export function AltTextButton({ media, onChange, name = "image" }: { media: MediaRef; onChange: (next: MediaRef) => void; name?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<LocalizedText | null>(null);

  const save = () => {
    if (!draft) return;
    onChange({ ...media, alt: draft });
    setDraft(null);
    void updateMediaAltAction({ id: media.id, alt: draft }).then(
      (r) => (r.ok ? router.refresh() : toast.error(`The media library was not updated. ${r.error}`)),
      () => toast.error("The media library was not updated. Check your connection."),
    );
  };

  return (
    <>
      <Button variant="ghost" size="sm" aria-label={`Describe ${name}`} onClick={() => setDraft(media.alt)}>
        Describe
      </Button>
      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent title="Image description" description="Read aloud by screen readers, and shown if the image does not load.">
          {draft && (
            <div className="space-y-4">
              <LocalizedInput idPrefix={`describe-${media.id}`} label="Alt text" value={draft} onChange={setDraft} />
              <div className="flex justify-end">
                <Button onClick={save}>Use this description</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
