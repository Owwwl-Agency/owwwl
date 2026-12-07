import { asset } from "@/lib/asset";

function gallery(folder: string) {
  return [1, 2, 3, 4].map((index) => asset(`/images/hero/${folder}/${index}.webp`));
}

export type HeroCard = {
  id: string;
  image: string;
  alt: string;
  caption?: string[];
  /** Hover flip frames, shown in order as 1.webp … 4.webp. */
  gallery?: string[];
  /** Words in the hover marquee, in order. */
  tags?: string[];
  /** Project URL. Cards without a link still show the hover cursor. */
  href?: string;
  /** Width / height. Defaults to the standard card ratio (305 / 410). */
  ratio?: number;
  /** Final grid position: offset of the card center from the stage center, in design px. */
  grid: { x: number; y: number };
};

/** Card width in the 1440px design; grid offsets are scaled by the rendered card width relative to it. */
export const HERO_DESIGN_CARD_WIDTH = 305;

export const SEQUENCE_CAPTION = ["Creative direction for brands", "that bite back."];

/** Cards that slide in one by one over the title. The last one stays in the center of the grid. */
export const HERO_CARDS: HeroCard[] = [
  {
    id: "edelweiss",
    image: asset("/images/hero/card-feathers.webp"),
    alt: "Close-up of pale peacock feathers",
    caption: SEQUENCE_CAPTION,
    gallery: gallery("feathers"),
    href: "https://www.behance.net/gallery/234219413/The-Architecture-of-Clean",
    tags: ["Edelweiss", "Branding & Web", "Cleaning"],
    grid: { x: -690, y: -67 },
  },
  {
    id: "bond-eye",
    image: asset("/images/hero/card-shore.webp"),
    alt: "Woman in an orange bikini lying on pale sand",
    caption: SEQUENCE_CAPTION,
    gallery: gallery("shore"),
    href: "https://www.bond-eye.com/",
    tags: ["Bond-Eye", "E-commerce redesign", "Swimwear"],
    grid: { x: -345, y: 164 },
  },
  {
    id: "booktour",
    image: asset("/images/hero/card-wave.webp"),
    alt: "Surfer riding inside a breaking wave",
    caption: SEQUENCE_CAPTION,
    gallery: gallery("wave"),
    href: "https://www.behance.net/gallery/232234677/Booktour-High-End-Travel-Booking",
    tags: ["Booktour", "Booking platform", "Travel"],
    grid: { x: 0, y: 0 },
  },
];

/** Cards hidden behind the center card that spread out into the grid. */
export const HERO_GRID_CARDS: HeroCard[] = [
  {
    id: "mazda",
    image: asset("/images/hero/grid-mazda.webp"),
    alt: "Red Mazda sports car on a city street",
    gallery: gallery("mazda"),
    href: "https://www.behance.net/gallery/78480769/Mazda",
    tags: ["Mazda", "Web", "Automotive"],
    grid: { x: -345, y: -286 },
  },
  {
    id: "baldinini",
    image: asset("/images/hero/grid-baldini.webp"),
    alt: "Model in a quilted vest among chrysanthemums",
    gallery: gallery("baldini"),
    tags: ["Baldinini", "Email marketing", "Footwear"],
    grid: { x: -690, y: 383 },
  },
  {
    id: "marc-jacobs",
    image: asset("/images/hero/grid-marc-jacobs.webp"),
    alt: "Models in yellow and pink feathered couture",
    gallery: gallery("marc-jacobs"),
    href: "https://www.behance.net/gallery/79082389/Marc-Jacobs",
    tags: ["Marc Jacobs", "E-commerce", "Fashion"],
    grid: { x: 345, y: -70 },
  },
  {
    id: "villeroy",
    image: asset("/images/hero/grid-villeroy.webp"),
    alt: "Terracotta vase with flowers beside a gift box",
    gallery: gallery("villeroy"),
    href: "https://www.villeroy-boch.com/",
    tags: ["Villeroy & Boch", "E-commerce", "Home & Tableware"],
    grid: { x: 345, y: 380 },
  },
  {
    id: "marshall",
    image: asset("/images/hero/grid-marshall.webp"),
    alt: "Person carrying a red bag with a Marshall speaker",
    gallery: gallery("marshal"),
    tags: ["Marshall", "Email & Promo", "Audio"],
    grid: { x: 690, y: 138 },
  },
];
