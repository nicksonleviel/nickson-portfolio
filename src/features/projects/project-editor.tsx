"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, Save } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/utils";
import { projectSchema, type Category, type Focus, type Project } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FocusTags } from "@/components/admin/focus-tags";
import { LocalizedInput } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { SeoFields } from "@/components/admin/seo-fields";
import { TagInput } from "@/components/admin/tag-input";
import { Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveProjectAction } from "./actions";
import { AppShowcaseEditor } from "./app-showcase-editor";
import { LinksEditor } from "./links-editor";
import { HighlightsEditor } from "./highlights-editor";
import { SectionsEditor } from "./sections-editor";

/** Validation issue paths for a nested object, with the prefix removed. */
const scoped = (errors: Record<string, string>, prefix: string) =>
  Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith(`${prefix}.`)).map(([k, v]) => [k.slice(prefix.length + 1), v]));

/** Projects saved before the list heading existed have none. */
const EMPTY_LABEL = { en: "", id: "" };

export function ProjectEditor({
  initial,
  isNew,
  media,
  categories,
  focuses,
}: {
  initial: Project;
  isNew: boolean;
  media: MediaAsset[];
  categories: Category[];
  focuses: Focus[];
}) {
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
        <TabsList className="max-w-full overflow-x-auto [&>button]:shrink-0 [&>button]:whitespace-nowrap max-sm:[&>button]:px-2.5">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="case-study">Case study</TabsTrigger>
          <TabsTrigger value="app">App showcase</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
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
                <Field label="Category" htmlFor="category" error={errors.category} hint="Manage categories on the Projects page.">
                  <Select id="category" value={project.category} onChange={(e) => patch({ category: e.target.value })}>
                    {!categories.some((c) => c.id === project.category) && (
                      <option value={project.category}>{project.category} (missing)</option>
                    )}
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.en || c.id}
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
            <div className="grid gap-x-4 sm:grid-cols-[14rem_1fr]">
              <Field label="Type" htmlFor="type" hint="Side projects have their own admin list. Both appear in the public gallery.">
                <Select id="type" value={project.type} onChange={(e) => patch({ type: e.target.value as Project["type"] })}>
                  <option value="project">Project</option>
                  <option value="side">Side project</option>
                </Select>
              </Field>
              <LocalizedInput idPrefix="role" label="Your role" value={project.role} onChange={(role) => patch({ role })} hint="Example: iOS developer. Shown on the project page." />
            </div>
          </Panel>
          <Panel title="Highlights and outcomes" description="Shown near the top of the project page. Leave empty to show nothing. Only write what you can back up.">
            <HighlightsEditor highlights={project.highlights} onChange={(highlights) => patch({ highlights })} errors={errors} />
            <div className="mt-5">
              <LocalizedInput idPrefix="outcomes" label="Outcomes" multiline rows={4} value={project.outcomes} onChange={(outcomes) => patch({ outcomes })} hint="One per line. Example: Released on the App Store." />
            </div>
          </Panel>
          <Panel title="Focus" description="Which roles this project is most relevant for. In a focused view, tagged projects come first and the rest follow.">
            <FocusTags label="Project focus" focuses={focuses} value={project.focuses} onChange={(next) => patch({ focuses: next })} />
          </Panel>
          <Panel title="Links" description="Repository, App Store page, demo or write-up. Only the links you add are shown.">
            <LinksEditor links={project.links} onChange={(links) => patch({ links })} errors={errors} />
          </Panel>

          <Panel title="Presentation">
            <LocalizedInput
              idPrefix="tech-label"
              label="List heading"
              hint="Optional. Such as Skills or Tools for a project without code. Empty shows Technologies."
              value={project.technologiesLabel ?? EMPTY_LABEL}
              onChange={(technologiesLabel) => patch({ technologiesLabel })}
            />
            <Field label={project.technologiesLabel?.en.trim() || "Technologies"} htmlFor="tech-input" hint="Press Enter to add. The first four show on cards.">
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
        <TabsContent value="app">
          <AppShowcaseEditor value={project.app} onChange={(app) => patch({ app })} media={media} errors={scoped(errors, "app")} />
        </TabsContent>
        <TabsContent value="seo">
          <Panel title="Search and sharing" description="Overrides for this project's search result and social preview.">
            <SeoFields
              idPrefix="project-seo"
              value={project.seo}
              onChange={(seo) => patch({ seo })}
              errors={scoped(errors, "seo")}
              titleHint="Leave empty to use the project title."
            />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
