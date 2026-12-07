import type Lenis from "lenis";
import { HERO_GRID_SCROLL_SCREENS } from "@/components/sections/Hero/Hero";

let lenis: Lenis | null = null;

// Sine keeps the peak speed low (~1.6x the average), so the scroll-driven animations replay calmly.
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/** Registered by SmoothScrollProvider; stays null when reduced motion disables Lenis. */
export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

/** ~1.3s per screen of distance, so the hero animations play back slowly. */
const SECONDS_PER_SCREEN = 1.3;
/** Hero ScrollTrigger `scrub` — the cards lag the scroll by this much. */
const HERO_SCRUB = 0.8;

function durationFor(screens: number, extra = 0) {
  return Math.min(Math.max(screens * SECONDS_PER_SCREEN + extra, 2), 8);
}

function scrollToY(target: number, extra = 0) {
  if (!lenis) {
    window.scrollTo({ top: target, behavior: "smooth" });
    return;
  }

  const screens = Math.abs(target - window.scrollY) / window.innerHeight;
  lenis.scrollTo(target, {
    duration: durationFor(screens, extra),
    easing: easeInOutSine,
    lock: true,
    force: true,
  });
}

export function scrollToTop() {
  scrollToY(0);
}

/** Scrolls until the hero cards sit in the grid — the same spot where the down button hides. */
export function scrollToHeroGrid() {
  const target = window.innerHeight * HERO_GRID_SCROLL_SCREENS;
  if (window.scrollY >= target - 4) return;
  // Subtract scrub so the cards land as the scroll finishes, matching Back To Top.
  scrollToY(target, -HERO_SCRUB);
}
