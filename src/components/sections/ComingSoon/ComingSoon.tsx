"use client";

import { useRef } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { CustomEase } from "gsap/CustomEase";
import { gsap, useGSAP } from "@/lib/gsap";
import { heroGridReady } from "@/lib/heroSignals";
import { openProjectDialog } from "@/lib/projectDialog";
import { FULL_MOTION_QUERY } from "@/constants/animation";
import { createFooterOverlay } from "@/components/layout/Footer/footerOverlay";
import { scrollToTop } from "@/lib/smoothScroll";
import { COMING_SOON_SOCIALS } from "@/data/footer";
import { PRIVACY_POLICY_URL } from "@/data/projectDialog";
import { createLetterDrop } from "./letterDrop";
import styles from "./ComingSoon.module.scss";

const INVERSE = "data-coming-soon";
const OPEN = 1.5;
const CLOSE = 1.25;
const EASE = "power3.inOut";
const SOCIAL_EASE = "socialSpring";

gsap.registerPlugin(CustomEase);
CustomEase.create(SOCIAL_EASE, "0.34, 1.56, 0.64, 1");

function Letters({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, wordIndex) => (
        <span key={wordIndex} className={styles.word}>
          {Array.from(word).map((char, charIndex) => (
            <span key={charIndex} className={styles.char} data-drop-char>
              {char}
            </span>
          ))}
          {wordIndex < words.length - 1 ? <span className={styles.space}> </span> : null}
        </span>
      ))}
    </>
  );
}

export function ComingSoon() {
  const root = useRef<HTMLElement>(null);
  const overlay = useRef<ReturnType<typeof createFooterOverlay> | null>(null);

  const goTop = useRef<() => void>(() => scrollToTop());

  const backToTop = () => goTop.current();

  useGSAP(
    () => {
      const setInverse = (on: boolean) => {
        document.documentElement.toggleAttribute(INVERSE, on);
      };

      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION_QUERY, () => {
        const hero = document.querySelector<HTMLElement>("[data-hero-shrink]");
        const gate = document.querySelector<HTMLElement>("[data-footer-gate]");
        const section = root.current!;
        const bar = section.querySelector<HTMLElement>("[data-coming-bar]");
        const next = section.querySelector<HTMLElement>("[data-copy-next]");
        const panel = section.querySelector<HTMLElement>("[data-coming-panel]");
        const socials = gsap.utils.toArray<HTMLElement>("[data-coming-social]", section);
        gsap.set(gate, { clearProps: "transform" });
        gsap.set(socials, { yPercent: 110, rotation: 6, transformOrigin: "0% 100%" });
        gsap.set("[data-panel-text]", { autoAlpha: 1, yPercent: 110 });
        gsap.set(panel, { autoAlpha: 0 });

        const scaleHero = (value: number, duration: number) => {
          if (!hero) return;
          gsap.to(hero, { scale: value, duration, ease: EASE, overwrite: true });
        };

        let drop: ReturnType<typeof createLetterDrop> | null = null;
        let expand: gsap.core.Timeline | null = null;
        let freezeLetters: gsap.core.Tween | null = null;
        let socialsOpen = false;
        let pendingTop = false;
        const ensureDrop = () => {
          drop ??= createLetterDrop(section);
          return drop;
        };
        const hideSocials = () => {
          socialsOpen = false;
          gsap.killTweensOf(socials);
          gsap.to(socials, {
            yPercent: 110,
            rotation: 6,
            duration: 0.28,
            ease: "power2.in",
            overwrite: true,
          });
        };
        const showSocials = () => {
          if (socialsOpen) return;
          socialsOpen = true;
          gsap.fromTo(
            socials,
            { yPercent: 110, rotation: 6, transformOrigin: "0% 100%" },
            { yPercent: 0, rotation: 0, duration: 0.65, ease: SOCIAL_EASE, stagger: 0.08, overwrite: true },
          );
        };
        const resetExpand = () => {
          freezeLetters?.kill();
          freezeLetters = null;
          expand?.kill();
          expand = null;
          hideSocials();
          gsap.set(socials, { yPercent: 110, rotation: 6, transformOrigin: "0% 100%" });
          if (bar) gsap.set(bar, { clearProps: "width,height" });
          gsap.set(next, { autoAlpha: 1, pointerEvents: "auto" });
          gsap.set(panel, { autoAlpha: 0, pointerEvents: "none" });
          gsap.set("[data-panel-title]", { fontSize: "40.3px", lineHeight: "46px" });
          gsap.set("[data-panel-email]", {
            fontSize: "40.3px",
            lineHeight: "46px",
            color: "transparent",
            webkitTextStroke: "0.62px #00000026",
          });
          gsap.set("[data-panel-text]", { autoAlpha: 1, yPercent: 110 });
        };
        const resetDrop = () => {
          resetExpand();
          drop?.pause(0);
          drop?.kill();
          drop = null;
          gsap.set("[data-drop-char]", { clearProps: "transform" });
          gsap.set("[data-copy-next]", { autoAlpha: 0, y: 20, pointerEvents: "none" });
        };
        const ensureExpand = () => {
          if (expand) return expand;
          const current = drop;
          current?.prepareSpread();
          expand = gsap.timeline({
            paused: true,
            defaults: { ease: EASE },
            onUpdate: () => current?.setSpread(),
            onComplete: () => {
              showSocials();
              freezeLetters?.kill();
              freezeLetters = gsap.delayedCall(2.4, () => current?.freezeSpread());
            },
            onReverseComplete: () => hideSocials(),
          });
          gsap.set(next, { autoAlpha: 1, y: 0, pointerEvents: "auto" });
          expand
            .fromTo(
              next,
              { autoAlpha: 1, y: 0, pointerEvents: "auto" },
              { autoAlpha: 0, pointerEvents: "none", duration: 0.5 },
              0,
            )
            .to(bar, { height: "65%", duration: 1.45, ease: "power3.inOut" }, 0)
            .to(bar, { width: "calc(100% - 40px)", duration: 1.3, ease: "power3.inOut" }, 0.14)
            .to(panel, { autoAlpha: 1, pointerEvents: "auto", duration: 0.5 }, 0.4)
            .to("[data-panel-title]", { fontSize: "65px", lineHeight: "72px", duration: 1.15 }, 0.28)
            .to("[data-panel-email]", { fontSize: "65px", lineHeight: "72px", duration: 1.15 }, 0.28)
            .to(
              "[data-panel-email]",
              {
                color: "#ff5d60",
                webkitTextStroke: "0px transparent",
                duration: 1.35,
                ease: "power2.inOut",
              },
              1.43,
            )
            .fromTo(
              "[data-panel-text]",
              { yPercent: 110 },
              { yPercent: 0, duration: 0.9, ease: "expo.out" },
              0.55,
            );
          return expand;
        };
        const playExpand = () => {
          const tl = ensureExpand();
          if (tl.progress() === 1) return;
          tl.timeScale(1).play();
        };
        const reverseExpand = (onDone?: () => void) => {
          freezeLetters?.kill();
          freezeLetters = null;
          hideSocials();
          if (!expand || expand.progress() === 0) {
            onDone?.();
            return;
          }
          expand.eventCallback("onReverseComplete", () => {
            hideSocials();
            drop?.settlePile();
            gsap.set(next, { autoAlpha: 1, y: 0, pointerEvents: "auto" });
            onDone?.();
          });
          drop?.rewindSpread();
          expand.timeScale(1).reverse();
        };

        const controls = createFooterOverlay({
          footer: section,
          canOpen: () => heroGridReady.get() || !document.querySelector("[data-footer-gate]"),
          openDuration: OPEN,
          closeDuration: CLOSE,
          onOpen: () => {
            setInverse(true);
            scaleHero(0.82, OPEN);
          },
          consumeDown: () => {
            const current = ensureDrop();
            if (!current.revealed()) {
              current.timeScale(1).play();
              return true;
            }
            playExpand();
            return true;
          },
          consumeUp: () => {
            if (expand && expand.progress() > 0) {
              reverseExpand();
              return true;
            }
            if (!drop || drop.progress() === 0) return false;
            drop.timeScale(1.15).reverse();
            return true;
          },
          onClose: () => {
            scaleHero(1, CLOSE);
          },
          onClosed: () => {
            resetDrop();
            setInverse(false);
            if (pendingTop) {
              pendingTop = false;
              scrollToTop();
            }
          },
        });

        goTop.current = () => {
          pendingTop = true;
          reverseExpand(() => {
            if (drop && drop.progress() > 0) {
              drop.timeScale(1.1).reverse(() => overlay.current?.close());
              return;
            }
            overlay.current?.close();
          });
        };
        overlay.current = controls;
        return () => {
          controls.destroy();
          overlay.current = null;
          resetDrop();
          gsap.set(hero, { clearProps: "transform" });
          setInverse(false);
        };
      });

      return () => setInverse(false);
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.section} aria-label="Coming soon">
      <div className={styles.stage}>
        <div className={styles.copy}>
          <h2 className={styles.title}>
            <Letters text="This Isn't Our " />
            <br className={styles.titleBreak} />
            <Letters text="Website." />
            <em className={styles.accent}>
              <Letters text="Not Yet." />
            </em>
          </h2>
          <p className={styles.text}>
            <Letters text="The real one is still in the workshop. We lose sleep over font weight and argue over verbs, and we won't open the doors until it looks inevitable." />
          </p>
        </div>

        <div className={styles.next} data-copy-next>
          <h2 className={styles.title}>
            Made It This <em className={styles.accentInline}>Far?</em>
          </h2>
          <p className={styles.nextText}>
            Then the presentation is for you: what we do, how we do it, and who we&apos;ve done it for. Or keep
            scrolling and book a call.
          </p>
          <a
            className={styles.download}
            href={asset("/Owwwl_Agency_Company_Profile.pdf")}
            download="Owwwl_Agency_Company_Profile.pdf"
          >
            <span className={styles.downloadLabel}>Download the Presentation</span>
            <span className={styles.downloadArrow} aria-hidden>
              <svg width="14" height="11" viewBox="0 0 14 11" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M13.6666 5.16667C13.6666 5.29927 13.6139 5.42645 13.5202 5.52022L8.85351 10.1869C8.65825 10.3821 8.34167 10.3821 8.14641 10.1869C7.95114 9.99162 7.95114 9.67504 8.14641 9.47978L11.9595 5.66667L0.499959 5.66667C0.223817 5.66667 -4.07701e-05 5.44281 -4.07822e-05 5.16667C-4.07942e-05 4.89052 0.223817 4.66667 0.499959 4.66667L11.9595 4.66667L8.14641 0.853554C7.95114 0.658291 7.95114 0.341709 8.14641 0.146447C8.34167 -0.0488153 8.65825 -0.0488153 8.85351 0.146447L13.5202 4.81311C13.6139 4.90688 13.6666 5.03406 13.6666 5.16667Z"
                  fill="currentColor"
                  fillRule="evenodd"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          </a>
        </div>
      </div>

      <div className={styles.bar} data-coming-bar>
        <div className={styles.barHead}>
          <div className={styles.barLead}>
            <span className={styles.mark} aria-hidden>
              <Image src={asset("/images/brand/mark.svg")} alt="" width={40} height={40} unoptimized />
            </span>
            <div className={styles.socials}>
              {COMING_SOON_SOCIALS.map((social) => (
                <div key={social.label} className={styles.socialClip}>
                  <a
                    className={styles.social}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    data-coming-social
                  >
                    <span className={styles.socialLabel}>{social.label}</span>
                    <span className={styles.socialArrow} aria-hidden>
                      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                        <path
                          d="M2.2 8.8 8.8 2.2M3.1 2.2h5.7v5.7"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </a>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.ghost}
              onClick={(event) => openProjectDialog({ origin: event.currentTarget, tab: "project" })}
            >
              Start Your Project
            </button>
            <button
              type="button"
              className={styles.pink}
              onClick={(event) => openProjectDialog({ origin: event.currentTarget, tab: "meet" })}
            >
              Schedule a Call
            </button>
          </div>
        </div>

        <div className={styles.panel} data-coming-panel>
          <div className={styles.panelCopy}>
            <h2 className={styles.panelTitle} data-panel-title>
              Bring Us The Brief.
            </h2>
            <a className={styles.panelEmail} href="mailto:hello@owwwl.online" data-panel-email>
              Hello@Owwwl.Online
            </a>
            <p className={styles.panelText}>
              <span className={styles.panelTextInner} data-panel-text>
                Send the brief, or just the idea. We&apos;ll read it, then ask the one question that matters: why
                should anyone care?
              </span>
            </p>
          </div>
          <div className={styles.panelBottom}>
            <p className={styles.legal}>
              ©2026 Owwwl Agency ·{" "}
              <a className={styles.legalLink} href={PRIVACY_POLICY_URL}>
                Privacy Policy
              </a>
            </p>
            <p className={styles.tagline}>Good luck forgetting us.</p>
            <button type="button" className={styles.toTop} onClick={backToTop} aria-label="Back to top">
              <svg width="12" height="14" viewBox="0 0 12 14" fill="none" aria-hidden>
                <path
                  d="M6 1.2v11.6M1.6 5.6 6 1.2l4.4 4.4"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
