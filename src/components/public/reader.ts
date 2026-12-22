"use client";

import { chunkText } from "./reader-text";

/**
 * Reads the page aloud with the browser's own speech (no service, nothing leaves the device).
 * One store for the whole site: the accessibility menu starts it, the player bar controls it.
 */

export type ReaderState = { status: "idle" | "playing" | "paused"; index: number; total: number; rate: number };

export const RATES = [0.8, 1, 1.25, 1.5] as const;

const IDLE: ReaderState = { status: "idle", index: 0, total: 0, rate: 1 };
let state: ReaderState = IDLE;
let chunks: { text: string; element: Element }[] = [];
/** Raised on every new utterance and every stop, so a late event from an old one is ignored. */
let run = 0;
/** Chrome may drop an utterance that nothing refers to, along with its events. */
let current: SpeechSynthesisUtterance | null = null;
const listeners = new Set<() => void>();

const set = (patch: Partial<ReaderState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

export const subscribeReader = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const readerState = () => state;
export const serverReaderState = () => IDLE;
export const canRead = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/** Things on a page that are controls or decoration, not reading matter. */
const SKIP = "[data-noread],[aria-hidden=true],[inert],[hidden],.sr-only,script,style,noscript,button:disabled,video,pre,svg,select,input,textarea";
const BLOCK = "h1,h2,h3,h4,h5,h6,p,li,dt,dd,figcaption,blockquote,td,th,div,section,article,header,aside,ul,ol,dl";

export type RoleWords = { button: string; link: string; selected: string };

const CONTROL = "a[href],button";

type Block = { text: string; element: Element; control: Element | null };

/** A link or button that stands on its own, rather than a word inside a sentence. */
function standsAlone(control: Element): boolean {
  if (control.matches("button,[data-button]") || getComputedStyle(control).display !== "inline") return true;
  return (control.parentElement?.textContent ?? "").trim() === (control.textContent ?? "").trim();
}

/** Says what a control is before its name, as a screen reader would. */
function announce({ text, control }: Block, words: RoleWords): string {
  if (!control) return text;
  const role = control.matches("button,[data-button]") ? words.button : words.link;
  const state = control.getAttribute("aria-pressed") === "true" ? `, ${words.selected}` : "";
  return `${role}: ${(control.getAttribute("aria-label") ?? text).trim()}${state}`;
}

/** The visible text of the main content, block by block, in reading order. */
function collect(root: Element, words: RoleWords): { text: string; element: Element }[] {
  const blocks: Block[] = [];
  // The last piece of text seen, to put a pause between the parts of a card that is one link.
  let inner: Element | null = null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const text = node.textContent?.replace(/\s+/g, " ") ?? "";
    if (!parent || !text.trim()) continue;
    const skipped = parent.closest(SKIP);
    if (skipped && root.contains(skipped)) continue;
    // display:none and visibility:hidden. Content still fading in (opacity 0) is read.
    if (parent.checkVisibility && !parent.checkVisibility({ visibilityProperty: true })) continue;
    const found = parent.closest(CONTROL);
    const control = found && root.contains(found) && standsAlone(found) ? found : null;
    const block = parent.closest(BLOCK) ?? root;
    const element = control ?? block;
    const last = blocks.at(-1);
    // Pieces of one line, such as words around a link, belong together.
    if (last?.element === element) last.text += control && inner !== block ? `, ${text}` : text;
    else blocks.push({ element, text, control });
    inner = block;
    // A link within a sentence is named where it is, so the sentence stays whole.
    if (found && !control && !node.nextSibling) blocks.at(-1)!.text += ` (${words.link})`;
  }
  // A lone separator is not worth a "Button" of its own.
  return blocks.flatMap((b) => (chunkText(b.text).length === 0 ? [] : chunkText(announce(b, words)).map((text) => ({ text, element: b.element }))));
}

function mark(element: Element | null) {
  document.querySelector("[data-reading]")?.removeAttribute("data-reading");
  if (!element) return;
  element.setAttribute("data-reading", "");
  const box = element.getBoundingClientRect();
  // Follows along only when the block is out of comfortable view.
  if (box.top < 96 || box.bottom > window.innerHeight - 140) element.scrollIntoView({ block: "center" });
}

function voiceFor(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const short = lang.slice(0, 2);
  const matching = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(short));
  return matching.find((v) => v.default) ?? matching.find((v) => v.localService) ?? matching[0] ?? null;
}

function speak(index: number) {
  const synth = window.speechSynthesis;
  const mine = ++run;
  synth.cancel();
  const chunk = chunks[index];
  if (!chunk) return stopReading();

  const lang = document.documentElement.lang === "id" ? "id-ID" : "en-US";
  const utterance = new SpeechSynthesisUtterance(chunk.text);
  utterance.lang = lang;
  utterance.voice = voiceFor(lang);
  utterance.rate = state.rate;
  utterance.onend = () => mine === run && speak(index + 1);
  utterance.onerror = (e) => {
    if (mine !== run || e.error === "interrupted" || e.error === "canceled") return;
    stopReading();
  };
  current = utterance;
  mark(chunk.element);
  set({ status: "playing", index, total: chunks.length });
  synth.speak(current);
}

export function startReading(words: RoleWords) {
  if (!canRead()) return;
  const main = document.getElementById("content");
  chunks = main ? collect(main, words) : [];
  if (chunks.length > 0) speak(0);
}

export function stopReading() {
  run++;
  chunks = [];
  current = null;
  if (canRead()) window.speechSynthesis.cancel();
  mark(null);
  set({ status: "idle", index: 0, total: 0 });
}

/** Pausing cancels and resuming starts the sentence again: the built-in pause is unreliable on phones. */
export function toggleReading() {
  if (state.status === "playing") {
    run++;
    window.speechSynthesis.cancel();
    set({ status: "paused" });
  } else if (state.status === "paused") speak(state.index);
}

export function stepReading(by: number) {
  if (state.status === "idle") return;
  const next = Math.min(Math.max(state.index + by, 0), chunks.length - 1);
  if (state.status === "playing") speak(next);
  else {
    set({ index: next });
    mark(chunks[next]?.element ?? null);
  }
}

export function setRate(rate: number) {
  set({ rate });
  if (state.status === "playing") speak(state.index);
}
