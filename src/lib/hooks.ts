import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

import { findBuild, keepPlace, type Place } from "./builds";
import { readStored, writeStored } from "./storage";

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
  );
}

export const useDarkMode = () => useMedia("(prefers-color-scheme: dark)");
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

/** A whole number kept in the address bar, so a plan can be bookmarked or shared. */
export function useUrlNumber(name: string, initial: number, min: number, max: number) {
  const [value, setValue] = useState(() => {
    const n = Number.parseInt(new URLSearchParams(location.search).get(name) ?? "", 10);
    return Number.isFinite(n) ? clamp(n, min, max) : initial;
  });
  useEffect(() => {
    const { pathname } = location;
    // Browsers limit how often the address can change, so wait for sliders to settle.
    const timer = setTimeout(() => {
      if (location.pathname !== pathname) return;
      const params = new URLSearchParams(location.search);
      if (params.get(name) === String(value)) return;
      params.set(name, String(value));
      history.replaceState(history.state, "", `?${params}`);
    }, 250);
    return () => clearTimeout(timer);
  }, [name, value]);
  return [value, setValue] as const;
}

/** The step reached in a build. Each plan (`key`) remembers its own, and saved builds keep theirs. */
export function useProgress(tool: string, key: string, total: number, id: string) {
  const [saved, setSaved] = useState(() => readStored<Place | null>(`step:${tool}`, null));
  const known = saved?.key === key ? saved : findBuild(id)?.place;
  const step = known?.key === key ? clamp(known.step, 0, total - 1) : 0;
  const setStep = (next: number) => {
    const value = { key, step: clamp(next, 0, total - 1) };
    setSaved(value);
    writeStored(`step:${tool}`, value);
    keepPlace(id, value);
  };
  return [step, setStep] as const;
}

/** Plan or build? A saved build can ask to open straight into building. */
export function useView<T extends string>(initial: T) {
  return useState<T>(() => (history.state?.view as T | undefined) ?? initial);
}

/** Keeps the screen on while `active`, so a phone beside the game doesn't go dark. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let done = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (done) void next.release();
        else lock = next;
      } catch {
        // Low battery or not allowed: nothing to do.
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [active]);
}

export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/** Arrow keys move through a build, unless the person is typing or on a slider. */
export function useArrowKeys(onBack: () => void, onNext: () => void) {
  const handlers = useRef({ onBack, onNext });
  useEffect(() => {
    handlers.current = { onBack, onNext };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowLeft") handlers.current.onBack();
      else if (e.key === "ArrowRight") handlers.current.onNext();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
}
