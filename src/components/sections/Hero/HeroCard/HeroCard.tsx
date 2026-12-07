import { Fragment, type CSSProperties } from "react";
import Image from "next/image";
import type { HeroCard as HeroCardData } from "@/data/hero";
import styles from "./HeroCard.module.scss";

type HeroCardProps = {
  card: HeroCardData;
  layer: number;
  kind: "sequence" | "grid";
};

function Marquee({ words }: { words: string[] }) {
  const set = words.map((word) => (
    <Fragment key={word}>
      <span className={styles.word}>{word}</span>
      <span className={styles.sep} aria-hidden>
        <svg width="1" height="9" viewBox="0 0 1 9">
          <line x1="0.5" y1="0" x2="0.5" y2="9" stroke="rgb(33 33 33 / 0.25)" strokeWidth="1" vectorEffect="nonScalingStroke" />
        </svg>
      </span>
    </Fragment>
  ));

  return (
    <div className={styles.marquee} data-hero-card-marquee>
      <div className={styles.marqueeTrack}>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className={styles.marqueeSet} aria-hidden={index > 0}>
            {set}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroCard({ card, layer, kind }: HeroCardProps) {
  const style = {
    "--layer": layer,
    ...(card.ratio && { "--card-ratio": card.ratio }),
  } as CSSProperties;

  return (
    <figure
      className={styles.card}
      style={style}
      data-hero-card={kind}
      data-grid-x={card.grid.x}
      data-grid-y={card.grid.y}
      {...(card.href && { "data-href": card.href })}
    >
      <div className={styles.inner}>
        <div className={styles.shot}>
          <div className={styles.media} data-hero-card-media>
            <Image
              src={card.image}
              alt={card.alt}
              fill
              sizes="(max-width: 1040px) 220px, (max-width: 1960px) 22vw, 416px"
              loading="eager"
              className={styles.image}
              data-hero-card-image
            />
            {card.gallery?.map((src) => (
              <div key={src} className={styles.frame} data-hero-card-frame>
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(max-width: 1040px) 220px, (max-width: 1960px) 22vw, 416px"
                  className={styles.frameImage}
                />
              </div>
            ))}
          </div>
          {card.tags && <Marquee words={card.tags} />}
        </div>
        {card.caption && (
          <figcaption className={styles.caption} data-hero-card-caption>
            {card.caption.map((line) => (
              <span key={line} className={styles.captionLine}>
                {line}
              </span>
            ))}
          </figcaption>
        )}
      </div>
    </figure>
  );
}
