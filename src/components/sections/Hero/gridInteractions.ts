import { gsap } from "@/lib/gsap";

type Bounds = { left: number; right: number; top: number; bottom: number };

type GridInteractionsOptions = {
  /** Element that receives the --pan-x / --pan-y variables. */
  stage: HTMLElement;
  /** Custom “View project” pointer that follows the mouse over a card. */
  cursor: HTMLElement;
  cards: HTMLElement[];
  topLayer: number;
  /** Grid extents in px relative to the stage center. */
  getBounds: () => Bounds;
  /** Free space kept around the grid edges when panning, in px. */
  getPadding: () => number;
  /** Scale applied to the cards in the opened grid. */
  getScale: () => number;
  panEnabled: boolean;
  reducedMotion: boolean;
};

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const HIDDEN = "inset(100% 0% 0% 0%)";
const SHOWN = "inset(0% 0% 0% 0%)";

export function createGridInteractions({
  stage,
  cursor,
  cards,
  topLayer,
  getBounds,
  getPadding,
  getScale,
  panEnabled,
  reducedMotion,
}: GridInteractionsOptions) {
  const finePointer = window.matchMedia(FINE_POINTER_QUERY).matches;
  const parts = (card: HTMLElement) => ({
    marquee: card.querySelector("[data-hero-card-marquee]"),
    frames: gsap.utils.toArray<HTMLElement>("[data-hero-card-frame]", card),
  });

  let active = false;
  let hovered: HTMLElement | null = null;
  const flips = new Map<HTMLElement, gsap.core.Timeline>();
  const hero = stage.closest("section") ?? stage;
  const follow = reducedMotion ? 0 : 0.35;
  const cursorX = gsap.quickTo(cursor, "x", { duration: follow, ease: "power3.out" });
  const cursorY = gsap.quickTo(cursor, "y", { duration: follow, ease: "power3.out" });
  gsap.set(cursor, { xPercent: -50, yPercent: -50, x: 0, y: 0 });

  const showCursor = (event?: PointerEvent) => {
    hero.setAttribute("data-project-cursor", "");
    if (event) {
      gsap.set(cursor, { x: event.clientX, y: event.clientY });
      cursorX(event.clientX);
      cursorY(event.clientY);
    }
    gsap.to(cursor, { autoAlpha: 1, duration: 0.2, ease: "power2.out", overwrite: "auto" });
  };

  const hideCursor = () => {
    hero.removeAttribute("data-project-cursor");
    gsap.to(cursor, { autoAlpha: 0, duration: 0.18, ease: "power2.out", overwrite: "auto" });
  };

  const flip = (card: HTMLElement) => {
    const existing = flips.get(card);
    if (existing) return existing;

    const { frames } = parts(card);
    const tl = gsap.timeline({ paused: true });

    frames.forEach((frame, index) => {
      const image = frame.querySelector("img");
      const last = index === frames.length - 1;
      const at = index * 0.28;
      gsap.set(frame, { clipPath: HIDDEN });
      if (image) gsap.set(image, { yPercent: 18, scale: 1.16 });
      tl.to(frame, { clipPath: SHOWN, duration: 0.55, ease: "power3.inOut" }, at);
      if (image) {
        tl.to(
          image,
          {
            yPercent: 0,
            scale: last ? 1 : 1.06,
            duration: last ? 0.85 : 0.7,
            ease: "power2.out",
          },
          at,
        );
      }
    });

    flips.set(card, tl);
    return tl;
  };

  const showFlip = (card: HTMLElement) => {
    const tl = flip(card);
    if (reducedMotion) {
      tl.progress(1);
      return;
    }
    tl.timeScale(1).play();
  };

  const hideFlip = (card: HTMLElement) => {
    const tl = flips.get(card);
    if (!tl) return;
    if (reducedMotion) {
      tl.progress(0);
      return;
    }
    tl.timeScale(1.15).reverse();
  };

  const focus = (target: HTMLElement | null) => {
    if (!active || target === hovered) return;
    const previous = hovered;
    hovered = target;

    cards.forEach((card) => {
      gsap.set(card, { zIndex: card === target ? topLayer + 1 : topLayer });
      const { marquee } = parts(card);
      if (marquee) gsap.to(marquee, { autoAlpha: card === target ? 1 : 0, duration: card === target ? 0.45 : 0.25, ease: "power2.out" });
    });

    if (previous) hideFlip(previous);
    if (target) showFlip(target);
    else hideCursor();
  };

  const pan = { x: 0, y: 0 };
  // The pan wrapper sits inside the scaled card, so its offset is divided back to screen px.
  const applyPan = () => {
    const scale = getScale();
    stage.style.setProperty("--pan-x", `${pan.x / scale}px`);
    stage.style.setProperty("--pan-y", `${pan.y / scale}px`);
  };
  const panX = gsap.quickTo(pan, "x", { duration: 1.4, ease: "power3.out", onUpdate: applyPan });
  const panY = gsap.quickTo(pan, "y", { duration: 1.4, ease: "power3.out", onUpdate: applyPan });

  // Pointer at an edge of the screen reveals the grid edge on that side.
  const onPointerMove = (event: PointerEvent) => {
    if (hovered && event.pointerType === "mouse") {
      cursorX(event.clientX);
      cursorY(event.clientY);
    }
    if (!active || !panEnabled || event.pointerType !== "mouse") return;

    const bounds = getBounds();
    const padding = getPadding();
    const halfW = window.innerWidth / 2;
    const halfH = window.innerHeight / 2;
    const nx = (event.clientX / window.innerWidth) * 2 - 1;
    const ny = (event.clientY / window.innerHeight) * 2 - 1;

    const range = {
      left: Math.max(0, -bounds.left + padding - halfW),
      right: Math.max(0, bounds.right + padding - halfW),
      top: Math.max(0, -bounds.top + padding - halfH),
      bottom: Math.max(0, bounds.bottom + padding - halfH),
    };

    panX(-nx * (nx < 0 ? range.left : range.right));
    panY(-ny * (ny < 0 ? range.top : range.bottom));
  };

  const listeners: Array<[EventTarget, string, EventListener]> = [];
  const listen = (target: EventTarget, type: string, handler: EventListener) => {
    target.addEventListener(type, handler);
    listeners.push([target, type, handler]);
  };

  const openProject = (card: HTMLElement) => {
    const href = card.dataset.href;
    if (!href) return;
    window.open(href, "_blank", "noopener,noreferrer");
  };

  cards.forEach((card) => {
    if (finePointer) {
      listen(card, "pointerenter", ((event: PointerEvent) => {
        if (!active) return;
        focus(card);
        showCursor(event);
      }) as EventListener);
      listen(card, "pointerleave", () => focus(null));
      listen(card, "click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (active) openProject(card);
      });
    } else {
      listen(card, "click", (event) => {
        event.stopPropagation();
        if (!active) return;
        if (hovered === card) openProject(card);
        else focus(card);
      });
    }
  });
  if (!finePointer) listen(stage, "click", () => focus(null));
  listen(window, "pointermove", onPointerMove as EventListener);

  return {
    enter() {
      if (active) return;
      active = true;
      hovered = null;
    },
    exit() {
      if (!active) return;
      active = false;
      hovered = null;
      hideCursor();
      panX(0);
      panY(0);

      gsap.set(cards, { zIndex: topLayer });
      cards.forEach((card) => {
        hideFlip(card);
        const { marquee } = parts(card);
        if (marquee) gsap.to(marquee, { autoAlpha: 0, duration: 0.25 });
      });
    },
    destroy() {
      hideCursor();
      gsap.killTweensOf(cursor);
      flips.forEach((tl) => tl.kill());
      flips.clear();
      listeners.forEach(([target, type, handler]) => target.removeEventListener(type, handler));
      stage.style.removeProperty("--pan-x");
      stage.style.removeProperty("--pan-y");
    },
  };
}
