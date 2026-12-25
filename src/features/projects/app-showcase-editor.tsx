"use client";

import { Trash2 } from "lucide-react";
import type { AppDevice, AppShowcase, MediaRef, Screenshot } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { thumbUrl } from "@/lib/cloudinary/urls";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { AltTextButton } from "@/components/admin/alt-text-button";
import { LocalizedInput } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { SortableList } from "@/components/admin/sortable-list";
import { Panel } from "@/components/admin/ui";

const MAX_SCREENSHOTS = 12;
/** A picked image becomes a screenshot with no caption yet. */
const asScreenshot = (m: MediaRef): Screenshot => ({ ...m, caption: { en: "", id: "" } });

/** Screenshots, demo video and store links of an app. Every field is optional. */
export function AppShowcaseEditor({
  value,
  onChange,
  media,
  errors,
}: {
  value: AppShowcase;
  onChange: (next: AppShowcase) => void;
  media: MediaAsset[];
  errors: Record<string, string>;
}) {
  const set = (patch: Partial<AppShowcase>) => onChange({ ...value, ...patch });
  // Each screenshot is used once, so an image that is already in the list is not offered again.
  const unused = media.filter((a) => !value.screenshots.some((s) => s.id === a.ref.id));

  return (
    <div className="space-y-6">
      <Panel title="Store links" description="Leave empty for projects that are not apps, or that are not available yet.">
        <Field label="App Store link" htmlFor="app-store-url" error={errors.appStoreUrl} hint="Open your app in the App Store and use Share > Copy Link.">
          <Input
            id="app-store-url"
            type="url"
            inputMode="url"
            placeholder="https://apps.apple.com/app/name/id123456789"
            value={value.appStoreUrl}
            aria-invalid={!!errors.appStoreUrl}
            onChange={(e) => set({ appStoreUrl: e.target.value.trim() })}
          />
        </Field>
        <Field label="TestFlight link" htmlFor="testflight-url" error={errors.testFlightUrl} hint="The public link from App Store Connect > TestFlight.">
          <Input
            id="testflight-url"
            type="url"
            inputMode="url"
            placeholder="https://testflight.apple.com/join/AbCd1234"
            value={value.testFlightUrl}
            aria-invalid={!!errors.testFlightUrl}
            onChange={(e) => set({ testFlightUrl: e.target.value.trim() })}
          />
        </Field>
      </Panel>

      <Panel title="App icon" description="Shown for this project on the phone in the home page hero. Use the square icon without rounded corners, at least 256 pixels wide. Without one, the phone shows the first letters of the title.">
        <MediaPicker assets={media} label="Choose icon" compact value={value.icon} onChange={(icon) => set({ icon })} />
      </Panel>

      <Panel title="Screenshots" description="Plain screenshots, without a device around them. The site draws the device or browser frame. Upload several at once, or drop them on the picker.">
        <Field label="Show as" htmlFor="app-device" hint="Website draws a browser window, for wide screenshots." className="max-w-xs">
          <Select id="app-device" value={value.device} onChange={(e) => set({ device: e.target.value as AppDevice })}>
            <option value="iphone">iPhone</option>
            <option value="ipad">iPad</option>
            <option value="website">Website</option>
          </Select>
        </Field>
        {value.screenshots.length > 0 && (
          <SortableList
            className="mb-4"
            items={value.screenshots}
            onReorder={(screenshots) => set({ screenshots })}
            renderRow={(shot, handle) => (
              <div className="flex items-center gap-3 rounded-md border border-border bg-background p-2">
                {handle}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumbUrl(shot.url, shot.type)} alt="" className="size-14 shrink-0 rounded-sm object-cover" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate">
                    {media.find((a) => a.ref.id === shot.id)?.name ?? "Screenshot"}
                    <span className="block truncate text-xs text-muted">{shot.alt.en || "No description yet."}</span>
                  </p>
                  {/* Optional. Left empty, nothing is shown under the screenshot. */}
                  <LocalizedInput
                    idPrefix={`caption-${shot.id}`}
                    label="Caption"
                    hint="Optional. Shown under the screenshot."
                    value={shot.caption}
                    onChange={(caption) => set({ screenshots: value.screenshots.map((s) => (s.id === shot.id ? { ...s, caption } : s)) })}
                  />
                </div>
                <AltTextButton
                  media={shot}
                  name={`screenshot ${value.screenshots.indexOf(shot) + 1}`}
                  onChange={(next) => set({ screenshots: value.screenshots.map((s) => (s.id === next.id ? { ...s, ...next } : s)) })}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove screenshot"
                  onClick={() => set({ screenshots: value.screenshots.filter((s) => s.id !== shot.id) })}
                >
                  <Trash2 />
                </Button>
              </div>
            )}
          />
        )}
        {value.screenshots.length < MAX_SCREENSHOTS && (
          <MediaPicker
            assets={unused}
            value={null}
            label="Add screenshot"
            compact
            max={MAX_SCREENSHOTS - value.screenshots.length}
            onAdd={(added) => set({ screenshots: [...value.screenshots, ...added.map(asScreenshot)].slice(0, MAX_SCREENSHOTS) })}
            onChange={(m) => m && set({ screenshots: [...value.screenshots, asScreenshot(m)] })}
          />
        )}
      </Panel>

      <Panel title="Demo video" description="A short screen recording.">
        <MediaPicker assets={media} kind="video" label="Choose video" value={value.demoVideo} onChange={(demoVideo) => set({ demoVideo })} />
      </Panel>
    </div>
  );
}
