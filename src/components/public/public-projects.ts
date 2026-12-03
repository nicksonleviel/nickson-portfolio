import type { ContentSnapshot, Project } from "@/lib/validation/content";

/** Projects a visitor may see: visible only, in admin-defined order. */
export function publicProjects(content: ContentSnapshot): Project[] {
  return content.projects.filter((p) => p.visibility === "visible").sort((a, b) => a.order - b.order);
}
