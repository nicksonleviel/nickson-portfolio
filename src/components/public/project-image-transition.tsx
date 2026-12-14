"use client";

import { ViewTransition, type ReactNode } from "react";
import { useMotionLevel } from "@/components/shared/reveal";

/**
 * Makes the image of a project card grow into the image of the project page, and back.
 * Only links with `transitionTypes={["project"]}` animate. Browsers without view
 * transitions, and the browser's own Back button, simply show the page.
 */
export function ProjectImageTransition({ projectId, children }: { projectId: string; children: ReactNode }) {
  const off = useMotionLevel() === "off";
  return (
    <ViewTransition name={`project-image-${projectId}`} share={off ? "none" : { project: "morph", default: "none" }} default="none">
      {children}
    </ViewTransition>
  );
}
