"use client";

import { useRef } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { gsap, useGSAP } from "@/lib/gsap";
import { heroGridReady } from "@/lib/heroSignals";
import { scrollToHeroGrid } from "@/lib/smoothScroll";
import { SEQUENCE_CAPTION } from "@/data/hero";
import { DURATION, EASE, FULL_MOTION_QUERY } from "@/constants/animation";
import styles from "./BottomNav.module.scss";

export function BottomNav() {
  const root = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const pill = pillRef.current;
      const line = lineRef.current;
      gsap.set(line, { autoAlpha: 0, yPercent: 60 });
      let swap: gsap.core.Timeline | null = null;

      const toggle = (gridReady: boolean) => {
        const motion = window.matchMedia(FULL_MOTION_QUERY).matches;
        swap?.kill();

        if (!motion) {
          gsap.set(pill, { autoAlpha: gridReady ? 0 : 1, yPercent: 0 });
          gsap.set(line, { autoAlpha: gridReady ? 1 : 0, yPercent: 0 });
          return;
        }

        const outgoing = gridReady ? pill : line;
        const incoming = gridReady ? line : pill;
        swap = gsap
          .timeline()
          .to(outgoing, { autoAlpha: 0, yPercent: 60, duration: DURATION.base, ease: "power2.in" })
          .fromTo(
            incoming,
            { autoAlpha: 0, yPercent: 60 },
            { autoAlpha: 1, yPercent: 0, duration: DURATION.slow, ease: EASE.outExpo },
          );
      };

      if (heroGridReady.get()) toggle(true);
      const unsubscribe = heroGridReady.subscribe(toggle);
      return () => {
        swap?.kill();
        unsubscribe();
      };
    },
    { scope: root },
  );

  return (
    <nav ref={root} className={styles.nav} aria-label="Main">
      <button type="button" ref={pillRef} className={styles.pill} onClick={scrollToHeroGrid} aria-label="Go down">
        <span className={styles.icon}>
          <Image src={asset("/images/icons/arrow-down.svg")} alt="" width={44} height={44} unoptimized />
        </span>
      </button>
      <p className={styles.line}>
        <span ref={lineRef} className={styles.lineInner}>
          {SEQUENCE_CAPTION.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </span>
      </p>
    </nav>
  );
}
