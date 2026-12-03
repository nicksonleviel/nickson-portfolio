"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, Save } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/utils";
import { PROJECT_CATEGORIES, projectSchema, type Project } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocalizedInput } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { TagInput } from "@/components/admin/tag-input";
import { Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveProjectAction } from "./actions";
import { SectionsEditor } from "./sections-editor";

const CATEGORY_NAMES: Record<Project["category"], string> = {
  ios: "iOS Development",
  software: "Software Engineering",
  "ai-ml": "AI / Machine Learning",
  web: "Web Development",
  experiments: "Experiments and Side Projects",
};

export function ProjectEditor({ initial, isNew, media }: { initial: Project; isNew: boolean; media: MediaAsset[] }) {
  const router = useRouter();
  const [project, setProject] = useState<Project>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAdminAction();

  const dirty = JSON.stringify(project) !== saved;
  const patch = (p: Partial<Project>) => setProject((cur) => ({ ...cur, ...p }));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function save() {
    const parsed = projectSchema.safeParse(project);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const i of parsed.error.issues) map[i.path.join(".")] ??= i.message;
      setErrors(map);
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setErrors({});
    run(() => saveProjectAction(parsed.data), {
      success: "Project saved to draft",
      refresh: !isNew,
      onSuccess: () => {
        setSaved(JSON.stringify(project));
        if (isNew) router.replace(`/admin/projects/${project.id}`);
      },
      onError: (r) => r.fieldErrors && setErrors(r.fieldErrors),
    });
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-end gap-2">
        {!isNew && (
          <Button asChild variant="secondary" size="sm">
            <Link href={`/admin/preview/en/projects/${project.slug}`} target="_blank">
              <Eye />
              Preview
            </Link>
          </Button>
        )}
        <Button size="sm" onClick={save} disabled={pending || (!dirty && !isNew)}>
          <Save />
          {pending ? "Saving..." : "Save draft"}
        </Button>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="case-study">Case study</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6">
          <Panel title="Basics">
            <LocalizedInput
              idPrefix="title"
              label="Project title"
              value={project.title}
              onChange={(title) => {
                patch({ title });
                if (!slugTouched) patch({ title, slug: slugify(title.en) });
              }}
            />
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="URL slug" htmlFor="slug" error={errors.slug} hint={`/projects/${project.slug || "your-project"}`}>
                <Input
                  id="slug"
                  value={project.slug}
                  aria-invalid={!!errors.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    patch({ slug: slugify(e.target.value) });
                  }}
                />
              </Field>
              <div className="grid grid-cols-2 gap-x-4">
                <Field label="Category" htmlFor="category">
                  <Select id="category" value={project.category} onChange={(e) => patch({ category: e.target.value as Project["category"] })}>
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_NAMES[c]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Year" htmlFor="year" error={errors.year}>
                  <Input
                    id="year"
                    inputMode="numeric"
                    placeholder="Optional"
                    value={project.year ?? ""}
                    onChange={(e) => {
                      const n = parseInt(e.target.value.replace(/\D/g, "").slice(0, 4), 10);
                      patch({ year: Number.isFinite(n) ? n : null });
                    }}
                  />
                </Field>
              </div>
            </div>
            <LocalizedInput idPrefix="summary" label="Short description" multiline rows={3} value={project.summary} onChange={(summary) => patch({ summary })} />
          </Panel>

          <Panel title="Presentation">
            <Field label="Technologies" htmlFor="tech-input" hint="Press Enter to add. The first four show on cards.">
              <TagInput id="tech-input" value={project.technologies} onChange={(technologies) => patch({ technologies })} />
            </Field>
            <div className="mt-2">
              <p className="mb-2 text-[0.8125rem] font-medium">Thumbnail</p>
              <MediaPicker assets={media} value={project.thumbnail} onChange={(thumbnail) => patch({ thumbnail })} label="Choose thumbnail" />
              <p className="mt-2 text-xs text-muted">Without a thumbnail, a quiet technical pattern is shown.</p>
            </div>
            <div className="mt-4 divide-y divide-border border-t border-border">
              <SwitchRow
                id="visible"
                label="Visible to visitors"
                description="Hidden projects stay in the draft and are left out of the next publish."
                checked={project.visibility === "visible"}
                onCheckedChange={(v) => patch({ visibility: v ? "visible" : "hidden" })}
              />
              <SwitchRow id="featured" label="Featured on homepage" checked={project.featured} onCheckedChange={(featured) => patch({ featured })} />
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="case-study">
          <SectionsEditor sections={project.sections} onChange={(sections) => patch({ sections })} media={media} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
