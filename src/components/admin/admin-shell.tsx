"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Award,
  Briefcase,
  ChartColumn,
  ChevronRight,
  FileText,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Link2,
  LayoutDashboard,
  Menu,
  Palette,
  Rocket,
  Search,
  Settings,
  Target,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { PublishBar, type PublishStatus } from "./publish-bar";

const NAV = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/profile", label: "Profile", icon: User },
      { href: "/admin/projects", label: "Projects", icon: FolderKanban },
      { href: "/admin/side-projects", label: "Side projects", icon: FlaskConical },
      { href: "/admin/experience", label: "Experience", icon: Briefcase },
      { href: "/admin/education", label: "Education", icon: GraduationCap },
      { href: "/admin/certifications", label: "Certifications", icon: Award },
      { href: "/admin/skills", label: "Skills", icon: Layers },
      { href: "/admin/focus", label: "Focus views", icon: Target },
      { href: "/admin/resume", label: "CV", icon: FileText },
      { href: "/admin/media", label: "Media library", icon: ImageIcon },
    ],
  },
  {
    label: "Site",
    items: [
      { href: "/admin/appearance", label: "Appearance", icon: Palette },
      { href: "/admin/seo", label: "SEO", icon: Search },
      { href: "/admin/analytics", label: "Analytics", icon: ChartColumn },
      { href: "/admin/links", label: "Application links", icon: Link2 },
      { href: "/admin/publishing", label: "Publishing", icon: Rocket },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
] as const;

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Admin",
  profile: "Profile",
  projects: "Projects",
  "side-projects": "Side projects",
  seo: "SEO",
  experience: "Experience",
  education: "Education",
  certifications: "Certifications",
  skills: "Skills",
  focus: "Focus views",
  resume: "CV",
  media: "Media library",
  appearance: "Appearance",
  analytics: "Analytics",
  links: "Application links",
  publishing: "Publishing",
  settings: "Settings",
  new: "New project",
};

function SidebarNav({ onNavigate, prototype }: { onNavigate?: () => void; prototype: boolean }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--glass-border)] px-5">
        <span aria-hidden className="grid size-8 place-items-center rounded-full border border-[var(--glass-border)] bg-elevated font-mono text-xs">
          A
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">Admin</p>
          <p className="font-mono text-[0.625rem] uppercase tracking-wider text-muted">Portfolio CMS</p>
        </div>
        {prototype && <Badge tone="accent" className="ml-auto">Prototype</Badge>}
      </div>
      <nav aria-label="Admin" className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-2 pb-2 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-muted">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex min-h-10 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors duration-[var(--duration-fast)]",
                        active ? "bg-elevated text-foreground shadow-[inset_0_1px_0_0_var(--glass-highlight)]" : "text-muted hover:bg-elevated/60 hover:text-foreground",
                      )}
                    >
                      {active && <span aria-hidden className="absolute -left-3 top-2 h-6 w-0.5 rounded-full bg-accent" />}
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-[var(--glass-border)] p-3">
        {!prototype && <SignOutButton onDone={onNavigate} />}
        <Link
          href="/"
          target="_blank"
          className="flex min-h-10 items-center rounded-lg px-2.5 text-sm text-muted transition-colors hover:bg-elevated/60 hover:text-foreground"
        >
          View live site
        </Link>
      </div>
    </div>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const crumbs = parts.map((p, i) => ({
    href: "/" + parts.slice(0, i + 1).join("/"),
    label: SEGMENT_LABELS[p] ?? "Edit",
    last: i === parts.length - 1,
  }));
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-[0.8125rem] text-muted">
        {crumbs.map((c) => (
          <li key={c.href} className="flex min-w-0 items-center gap-1.5">
            {c.last ? (
              <span aria-current="page" className="truncate text-foreground">
                {c.label}
              </span>
            ) : (
              <>
                <Link href={c.href} className="truncate transition-colors hover:text-foreground">
                  {c.label}
                </Link>
                <ChevronRight className="size-3.5 shrink-0" aria-hidden />
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function AdminShell({
  children,
  status,
  prototype,
}: {
  children: ReactNode;
  status: PublishStatus;
  prototype: boolean;
}) {
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr] lg:gap-3 lg:p-3">
      <aside className="glass-strong sticky top-3 hidden h-[calc(100dvh-1.5rem)] overflow-hidden rounded-xl lg:block">
        <SidebarNav prototype={prototype} />
      </aside>

      <DialogPrimitive.Root open={drawer} onOpenChange={setDrawer}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm data-[state=open]:animate-[fade-in_var(--duration-base)_var(--ease-out)] lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="glass-strong fixed inset-y-2 left-2 z-50 w-72 max-w-[85vw] overflow-hidden rounded-xl data-[state=open]:animate-[drawer-in_var(--duration-slow)_var(--ease-out)] lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Admin navigation</DialogPrimitive.Title>
            <SidebarNav prototype={prototype} onNavigate={() => setDrawer(false)} />
            <DialogPrimitive.Close
              className="absolute right-3 top-3.5 grid size-9 place-items-center rounded-md text-muted hover:bg-elevated hover:text-foreground"
              aria-label="Close navigation"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="flex min-w-0 flex-col">
        <header className="glass sticky top-3 z-30 mx-3 mt-3 flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-4 py-2 sm:mx-4 lg:mx-0 lg:mt-0 lg:top-3">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            className="grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-elevated lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <Breadcrumbs />
          </div>
          <PublishBar status={status} />
        </header>

        {prototype && (
          <p className="glass mx-3 mt-3 rounded-xl bg-accent-soft px-4 py-2 text-center text-xs text-accent-text sm:mx-4 lg:mx-0">
            Prototype mode: data lives in this dev server&apos;s memory and resets on restart. No authentication is active.
          </p>
        )}

        <main id="admin-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-4" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
