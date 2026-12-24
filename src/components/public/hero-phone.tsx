"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotionConfig, type Transition } from "motion/react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Contrast, Copy, Layers, Mail, MessageCircle, MousePointerClick, UserRound, X } from "lucide-react";
import { whatsappUrl } from "@/lib/contact";
import type { AppDevice, Appearance, Locale, MediaRef } from "@/lib/validation/content";
import { NewTab } from "@/components/shared/new-tab";
import { MediaImage } from "@/components/shared/media-image";
import { useMotionLevel } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { screenFit } from "./screen-fit";
import { SiteLink } from "./site-link";
import { useColorMode } from "./theme-toggle";

export type PhoneProject = {
  id: string;
  href: string;
  title: string;
  summary: string;
  technologies: string[];
  icon: MediaRef | null;
  /** Full screens for the opened app. */
  screens: MediaRef[];
  device: AppDevice;
  /** Shown at the top when there are no screens. */
  thumbnail: MediaRef | null;
};

export type HeroPhoneProps = {
  locale: Locale;
  name: string;
  title: string;
  portrait: MediaRef | null;
  projects: PhoneProject[];
  stack: { id: string; name: string; skills: string[] }[];
  contact: { email: string; phone: string; links: { id: string; name: string; url: string }[] };
  /** The site's colors, for when the phone is in the other mode. `accents` is only filled for a custom accent. */
  preset: Appearance["preset"];
  accents: Record<"dark" | "light", CSSProperties | undefined>;
  /** Offers the light and dark switch. Null when visitors may not change the mode. */
  defaultMode: "dark" | "light" | null;
  labels: Record<
    "phone" | "hint" | "stack" | "contact" | "close" | "caseStudy" | "previousScreen" | "nextScreen" | "writeEmail" | "copyEmail" | "copied" | "call" | "copyPhone" | "phoneCopied" | "copyFailed" | "toLight" | "toDark" | "lightOn" | "darkOn",
    string
  >;
};

type Notice = { key: number; text: string; icon: ReactNode };

const OPEN: Transition = { type: "spring", stiffness: 320, damping: 32, mass: 0.9 };
const INSTANT: Transition = { duration: 0 };

/** The visitor's own time, like a phone would show. */
function Clock() {
  const time = useSyncExternalStore(
    (changed) => {
      const timer = window.setInterval(changed, 5000);
      return () => window.clearInterval(timer);
    },
    () => {
      const now = new Date();
      return `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
    },
    () => "9:41",
  );
  return <span className="tabular-nums tracking-[0.06em]">{time}</span>;
}

const initials = (title: string) =>
  title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();

function ProjectIcon({ project, index, locale, className = "text-lg" }: { project: PhoneProject; index: number; locale: Locale; className?: string }) {
  if (project.icon) {
    // The name is written under the icon, so the picture itself stays silent.
    return <MediaImage media={{ ...project.icon, alt: { en: "", id: "" } }} locale={locale} sizes="64px" priority />;
  }
  return (
    // Drawn by CSS, so the app is named by its title alone.
    <span
      aria-hidden
      data-initials={initials(project.title)}
      className={cn("phone-tile grid size-full place-items-center font-display font-semibold leading-none tracking-tight before:content-[attr(data-initials)]", className)}
      style={{ "--tile": index % 4 } as CSSProperties}
    />
  );
}

/**
 * A small working phone for the home hero. The published projects are its apps: an icon
 * springs open into the app, the bar at the bottom (or Escape, or a swipe up) closes it, and
 * the pill at the top answers what the visitor does. Everything in it also exists elsewhere on the page.
 */
export function HeroPhone({ locale, name, title, portrait, projects, stack, contact, preset, accents, defaultMode, labels }: HeroPhoneProps) {
  const uid = useId();
  const still = useReducedMotionConfig() ?? false;
  const level = useMotionLevel();
  const { mode: siteMode } = useColorMode(defaultMode ?? "dark");
  // The phone follows the site until its own switch is used. The site's switch brings it back in line.
  const [flipped, setFlipped] = useState(false);
  const [followed, setFollowed] = useState(siteMode);
  if (followed !== siteMode) {
    setFollowed(siteMode);
    setFlipped(false);
  }
  const other = siteMode === "dark" ? "light" : "dark";
  const mode = flipped ? other : siteMode;
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [said, setSaid] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const timer = useRef(0);
  const fade = useRef(0);

  const show = useCallback((text: string, icon: ReactNode, duration = 2200) => {
    window.clearTimeout(timer.current);
    setNotice({ key: Date.now(), text, icon });
    timer.current = window.setTimeout(() => setNotice(null), duration);
  }, []);

  // One hint, when the phone is on screen and nothing has happened yet.
  useEffect(() => {
    const element = screen.current;
    if (!element || projects.length === 0) return;
    let wait = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        wait = window.setTimeout(() => {
          if (!opener.current) show(labels.hint, <MousePointerClick className="size-3.5" />, 3600);
        }, 1400);
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(wait);
    };
  }, [labels.hint, projects.length, show]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(fade.current);
    },
    [],
  );

  const open = (id: string, text: string, icon: ReactNode) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpenId(id);
    show(text, icon, 1500);
  };
  const close = useCallback(() => {
    setOpenId(null);
    setNotice(null);
  }, []);

  // Keyboard and screen reader users follow the app in and out.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (openId) panel.current?.focus({ preventScroll: true });
    else if (wasOpen.current) opener.current?.focus({ preventScroll: true });
    wasOpen.current = !!openId;
  }, [openId]);

  const announce = (text: string, icon: ReactNode) => {
    show(text, icon);
    setSaid(text);
  };
  const copy = async (value: string, done: string) => {
    // Without a clipboard (an old browser, or a page without https) this fails like a refused one.
    const copied = await Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(() => true, () => false);
    if (copied) announce(done, <Check className="size-3.5" />);
    else announce(labels.copyFailed, <X className="size-3.5" />);
  };
  const switchMode = () => {
    announce(mode === "dark" ? labels.lightOn : labels.darkOn, <Contrast className="size-3.5" />);
    const element = screen.current;
    element?.classList.add("theme-switching");
    window.clearTimeout(fade.current);
    fade.current = window.setTimeout(() => element?.classList.remove("theme-switching"), 350);
    setFlipped(!flipped);
  };

  const openProject = projects.find((p) => p.id === openId);
  const few = projects.length <= 6;
  // A screenshot brings its own clock and battery.
  const ownStatusBar = !!openProject && showsScreens(openProject);
  const hasContact = !!contact.email || !!contact.phone || contact.links.length > 0;
  const dock = [
    stack.length > 0 && { id: "stack", label: labels.stack, icon: Layers },
    hasContact && { id: "contact", label: labels.contact, icon: Mail },
    defaultMode && { id: "mode", label: mode === "dark" ? labels.toLight : labels.toDark, icon: Contrast },
  ].filter((d) => !!d);
  const openDock = dock.find((d) => d.id === openId);
  const appTitle = openProject?.title ?? openDock?.label ?? "";

  return (
    <div className="relative flex h-full items-center justify-center py-2">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_50%,var(--accent-soft),transparent_75%)]" />

      <div
        role="group"
        aria-label={labels.phone}
        // The opening animation (site-intro.tsx) opens its window in the shape of this frame.
        data-intro-target=""
        data-noread=""
        className="relative h-[35rem] w-[17.25rem] shrink-0 rounded-[3rem] bg-[var(--device-body)] p-[0.5rem] shadow-[inset_0_0_0_1.5px_var(--device-edge),0_40px_70px_-38px_var(--shadow-color)]"
        onKeyDown={(e) => {
          if (e.key === "Escape" && openId) {
            e.stopPropagation();
            close();
          }
        }}
      >
        <div
          ref={screen}
          {...(flipped && { "data-preset": preset, "data-mode": mode, style: accents[mode] })}
          className="phone-wallpaper relative isolate size-full overflow-hidden rounded-[2.5rem] text-foreground"
        >
          {/* Home screen. It cannot be reached while an app covers it. */}
          <div inert={!!openId} className={cn("flex h-full flex-col px-4 pb-3 pt-14 transition-[filter,opacity] duration-300", openId && "opacity-50 blur-[6px]")}>
            <div className="flex items-center gap-3 rounded-[1.375rem] border border-[var(--glass-border)] bg-[var(--glass-fill-strong)] p-3">
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-elevated">
                {portrait ? (
                  <MediaImage media={portrait} locale={locale} sizes="64px" priority className="object-[50%_20%]" />
                ) : (
                  <UserRound aria-hidden className="size-5 text-muted" />
                )}
              </span>
              <div className="min-w-0">
                <p className="line-clamp-2 text-[0.8125rem] font-semibold leading-tight">{name}</p>
                {/* A long title, such as "Software Engineer | iOS Development | AI/ML", wraps instead of being cut off. */}
                {title && <p className="mt-0.5 text-balance break-words text-[0.6875rem] leading-snug text-muted">{title}</p>}
              </div>
            </div>

            {/* A few projects get larger icons, so the screen never looks empty. */}
            <ul className={cn("mt-5 grid", few ? "grid-cols-3 gap-x-3 gap-y-4" : "grid-cols-4 gap-x-2 gap-y-3")}>
              {projects.map((p, i) => (
                <li key={p.id} className={cn("min-w-0", level !== "off" && "rise-in")} style={level === "off" ? undefined : { animationDelay: `calc(var(--intro-early-delay, 0s) + ${0.25 + i * 0.05}s)` }}>
                  <button
                    type="button"
                    onClick={() => open(p.id, p.title, <span className="block size-5 overflow-hidden rounded-[0.3rem]"><ProjectIcon project={p} index={i} locale={locale} className="text-[0.5rem]" /></span>)}
                    className="press group flex w-full flex-col items-center gap-1 rounded-lg"
                  >
                    <motion.span
                      layoutId={still ? undefined : `${uid}-${p.id}`}
                      transition={OPEN}
                      style={{ borderRadius: 14 }}
                      className={cn("block overflow-hidden", few ? "size-16" : "size-[3.125rem]", "shadow-[0_6px_14px_-8px_var(--shadow-color)]")}
                    >
                      <ProjectIcon project={p} index={i} locale={locale} />
                    </motion.span>
                    <span className="line-clamp-2 w-full break-words text-center text-[0.625rem] font-medium leading-tight">{p.title}</span>
                  </button>
                </li>
              ))}
            </ul>

            {dock.length > 0 && (
              <ul className="mt-auto flex justify-center gap-4 rounded-[1.625rem] border border-[var(--glass-border)] bg-[var(--glass-fill)] p-2.5">
                {dock.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      aria-label={d.label}
                      title={d.label}
                      onClick={() => (d.id === "mode" ? switchMode() : open(d.id, d.label, <d.icon className="size-3.5" />))}
                      className="press block rounded-[0.875rem]"
                    >
                      <motion.span
                        layoutId={still || d.id === "mode" ? undefined : `${uid}-${d.id}`}
                        transition={OPEN}
                        style={{ borderRadius: 14 }}
                        className="grid size-[3.125rem] place-items-center bg-elevated text-foreground"
                      >
                        <d.icon aria-hidden className="size-5" />
                      </motion.span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <AnimatePresence>
            {openId && (
              <motion.div
                key={openId}
                ref={panel}
                role="group"
                aria-label={appTitle}
                tabIndex={-1}
                layoutId={still ? undefined : `${uid}-${openId}`}
                initial={still ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                exit={still ? { opacity: 0 } : undefined}
                transition={still ? INSTANT : OPEN}
                style={{ borderRadius: 40 }}
                className="absolute inset-0 z-10 overflow-hidden bg-background outline-none"
              >
                <motion.div
                  layout={still ? false : "position"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={still ? INSTANT : { duration: 0.22, delay: 0.06, layout: OPEN }}
                  // A fixed size: the content keeps its shape while the panel grows around it.
                  className="h-[34rem] w-[16.25rem]"
                >
                  {openProject && (
                    <ProjectApp project={openProject} index={projects.indexOf(openProject)} locale={locale} cta={labels.caseStudy} labels={{ previous: labels.previousScreen, next: labels.nextScreen }} still={still} />
                  )}
                  {openId === "stack" && (
                    <AppPage title={labels.stack}>
                      {stack.map((c) => (
                        <section key={c.id} className="mb-5">
                          <h3 className="mb-2 font-mono font-medium text-[0.625rem] uppercase tracking-[0.12em] text-muted">{c.name}</h3>
                          <ul className="flex flex-wrap gap-1.5">
                            {c.skills.map((s, i) => (
                              <li key={`${i}-${s}`} className="rounded-full bg-elevated px-2.5 py-1 text-[0.6875rem]">
                                {s}
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                    </AppPage>
                  )}
                  {openId === "contact" && (
                    <AppPage title={labels.contact}>
                      {[
                        { value: contact.email, href: `mailto:${contact.email}`, icon: Mail, action: labels.writeEmail, copy: labels.copyEmail, done: labels.copied, external: false },
                        // The number opens a WhatsApp chat, not a call.
                        { value: contact.phone, href: whatsappUrl(contact.phone), icon: MessageCircle, action: labels.call, copy: labels.copyPhone, done: labels.phoneCopied, external: true },
                      ]
                        .filter((c) => c.value && c.href)
                        .map((c) => (
                          <div key={c.action} className="mb-3 rounded-lg bg-surface p-3.5">
                            <p className="break-words text-[0.8125rem] font-medium">{c.value}</p>
                            <div className="mt-3 grid gap-2">
                              <Button asChild size="sm" className="rounded-full">
                                <a href={c.href} {...(c.external && { target: "_blank", rel: "noopener noreferrer" })}>
                                  <c.icon aria-hidden />
                                  {c.action}
                                  {c.external && <NewTab locale={locale} />}
                                </a>
                              </Button>
                              <Button size="sm" variant="subtle" className="rounded-full bg-elevated" onClick={() => copy(c.value, c.done)}>
                                <Copy aria-hidden />
                                {c.copy}
                              </Button>
                            </div>
                          </div>
                        ))}
                      {contact.links.length > 0 && (
                        <ul className="divide-y divide-border rounded-lg bg-surface">
                          {contact.links.map((l) => (
                            <li key={l.id}>
                              <a href={l.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-11 items-center justify-between rounded-lg px-3.5 text-[0.8125rem]">
                                {l.name}
                                <NewTab locale={locale} />
                                <ArrowRight aria-hidden className="size-3.5 -rotate-45 text-muted transition-colors group-hover:text-accent-text" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </AppPage>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status bar and the pill, above every app. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20">
            <div className={cn("flex h-11 items-center justify-between px-6 pt-1 text-[0.75rem] font-semibold transition-opacity", (notice || ownStatusBar) && "opacity-0")}>
              <Clock />
              <span className="flex h-2.5 w-5 rounded-[0.2rem] border border-current p-px">
                <span className="w-3/4 rounded-[0.1rem] bg-current" />
              </span>
            </div>
            <motion.div
              data-phone-pill={notice ? "open" : "idle"}
              initial={false}
              animate={notice ? { width: 212, height: 36 } : { width: 76, height: 22 }}
              transition={still ? INSTANT : { type: "spring", stiffness: 420, damping: 26 }}
              style={{ borderRadius: 18, x: "-50%" }}
              className="absolute left-1/2 top-2.5 overflow-hidden bg-black text-white"
            >
              <AnimatePresence initial={false}>
                {notice && (
                  <motion.p
                    key={notice.key}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={still ? INSTANT : { duration: 0.2, delay: 0.08 }}
                    className="absolute inset-0 flex items-center justify-center gap-2 px-4 text-[0.75rem] font-medium"
                  >
                    <span className="shrink-0">{notice.icon}</span>
                    <span className="truncate">{notice.text}</span>
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          <AnimatePresence>
            {openId && (
              <motion.button
                type="button"
                aria-label={labels.close}
                title={labels.close}
                onClick={close}
                // A short swipe up closes the app too.
                onPanEnd={(_, info) => info.offset.y < -24 && close()}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={still ? INSTANT : { duration: 0.2 }}
                className="group absolute inset-x-12 bottom-0 z-20 grid h-8 touch-none place-items-center rounded-full"
              >
                <span className="h-[0.3rem] w-28 rounded-full bg-foreground/70 transition-[width,background-color] duration-[var(--duration-base)] group-hover:w-32 group-hover:bg-foreground" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

function AppPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="scroll-thin h-full overflow-y-auto px-4 pb-12 pt-16">
      <h2 className="mb-5 text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </div>
  );
}

/** Shape of the phone's own screen. */
const SCREEN_RATIO = 260 / 544;

const showsScreens = (p: PhoneProject) => p.device === "iphone" && p.screens.length > 0;

function ProjectApp({
  project,
  index,
  locale,
  cta,
  labels,
  still,
}: {
  project: PhoneProject;
  index: number;
  locale: Locale;
  cta: string;
  labels: { previous: string; next: string };
  still: boolean;
}) {
  const strip = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; screen: number } | null>(null);
  const settle = useRef(0);
  const [shown, setShown] = useState(0);
  const { screens, thumbnail } = project;
  const full = showsScreens(project);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const goTo = (screen: number) => {
    const list = strip.current;
    list?.scrollTo({ left: ((screen + screens.length) % screens.length) * list.clientWidth, behavior: still ? "instant" : "smooth" });
  };
  // Fingers scroll the screens by themselves. A mouse has to be followed by hand.
  const grab = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || screens.length < 2) return;
    window.clearTimeout(settle.current);
    const list = e.currentTarget;
    list.setPointerCapture(e.pointerId);
    list.style.scrollSnapType = "none";
    drag.current = { x: e.clientX, left: list.scrollLeft, screen: Math.round(list.scrollLeft / list.clientWidth) };
  };
  const pull = (e: PointerEvent<HTMLUListElement>) => {
    if (drag.current) e.currentTarget.scrollTo({ left: drag.current.left + drag.current.x - e.clientX, behavior: "instant" });
  };
  const release = (e: PointerEvent<HTMLUListElement>) => {
    if (!drag.current) return;
    const { x, screen } = drag.current;
    drag.current = null;
    const moved = x - e.clientX;
    const step = Math.abs(moved) > 36 ? Math.sign(moved) : 0;
    const target = Math.min(Math.max(screen + step, 0), screens.length - 1);
    goTo(target);
    // Snapping stays off until the screen has really arrived. Turned back on earlier, mid-scroll,
    // it would pull the screen back to whichever one is nearest at that moment. A slow device can
    // take well over half a second, so this waits for the position, not for a fixed time.
    const list = e.currentTarget;
    const goal = target * list.clientWidth;
    const started = performance.now();
    const restore = () => {
      if (Math.abs(list.scrollLeft - goal) <= 1 || performance.now() - started > 2500) {
        list.style.removeProperty("scroll-snap-type");
        return;
      }
      settle.current = window.setTimeout(restore, 50);
    };
    settle.current = window.setTimeout(restore, 50);
  };
  const image = full ? null : (thumbnail ?? screens[0] ?? null);

  const details = (
    <>
      <h2 className="text-base font-semibold leading-tight tracking-tight">{project.title}</h2>
      <p className={cn("mt-1.5 text-[0.75rem] leading-snug text-muted", full ? "line-clamp-2" : "line-clamp-5")}>{project.summary}</p>
      {!full && project.technologies.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {project.technologies.slice(0, 5).map((tech) => (
            <li key={tech} className="rounded-full bg-elevated px-2.5 py-1 text-[0.6875rem]">
              {tech}
            </li>
          ))}
        </ul>
      )}
      <Button asChild size="sm" className="group mt-3 w-full rounded-full">
        <SiteLink href={project.href}>
          {cta}
          <ArrowRight aria-hidden className="transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" />
        </SiteLink>
      </Button>
    </>
  );

  if (full) {
    return (
      <div className="relative h-full">
        <ul
          ref={strip}
          tabIndex={-1}
          onScroll={(e) => setShown(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          onPointerDown={grab}
          onPointerMove={pull}
          onPointerUp={release}
          onPointerCancel={release}
          onDragStart={(e) => e.preventDefault()}
          className={cn("flex h-full snap-x snap-mandatory select-none overflow-x-auto bg-black outline-none [scrollbar-width:none]", screens.length > 1 && "cursor-grab active:cursor-grabbing")}
        >
          {screens.map((shot) => (
            <li key={shot.id} className="h-full w-full shrink-0 snap-center">
              <MediaImage media={shot} locale={locale} sizes="260px" priority className={cn("object-top", screenFit(shot, SCREEN_RATIO, 0.05) === "object-contain" && "object-contain object-center")} />
            </li>
          ))}
        </ul>
        {screens.length > 1 &&
          [
            { label: labels.previous, step: -1, side: "left-3", Icon: ChevronLeft },
            { label: labels.next, step: 1, side: "right-3", Icon: ChevronRight },
          ].map(({ label, step, side, Icon }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => goTo(shown + step)}
              className={cn("press absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill-solid)] text-foreground", side)}
            >
              <Icon aria-hidden className="size-4" />
            </button>
          ))}
        <div className="absolute inset-x-2.5 bottom-9 rounded-[1.375rem] border border-[var(--glass-border)] bg-[var(--glass-fill-solid)] p-3.5 backdrop-blur-xl">
          {screens.length > 1 && (
            <div aria-hidden className="mb-2.5 flex justify-center gap-1.5">
              {screens.map((s, i) => (
                <span key={s.id} className={cn("h-1 rounded-full transition-[width,background-color] duration-[var(--duration-base)]", i === shown ? "w-4 bg-accent" : "w-1 bg-border-strong")} />
              ))}
            </div>
          )}
          {details}
        </div>
      </div>
    );
  }
  return (
    <div className="scroll-thin h-full overflow-y-auto px-4 pb-12 pt-16">
      {!image && (
        <div className="mb-4 size-[4.5rem] overflow-hidden rounded-[1.125rem]">
          <ProjectIcon project={project} index={index} locale={locale} className="text-2xl" />
        </div>
      )}
      {image && (
        <div className="mb-4 aspect-[4/3] overflow-hidden rounded-[1.125rem] border border-border bg-surface">
          <MediaImage media={image} locale={locale} sizes="260px" priority />
        </div>
      )}
      {details}
    </div>
  );
}
