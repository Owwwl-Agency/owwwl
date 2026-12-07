import type { Metadata, Viewport } from "next";
import "lenis/dist/lenis.css";
import "@/styles/globals.scss";
import { fontVariables } from "@/config/fonts";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Header } from "@/components/layout/Header/Header";
import { BottomNav } from "@/components/layout/BottomNav/BottomNav";
import { ProjectDialog } from "@/components/layout/ProjectDialog/ProjectDialog";
import { Grain } from "@/components/ui/Grain/Grain";
import { ComingSoon } from "@/components/sections/ComingSoon/ComingSoon";

const title = "Owwwl — Creative Direction for Brands That Bite Back";
const description =
  "Boutique creative agency. Branding, websites, e-commerce, email marketing and mobile apps, from the first name to the launch.";
const ogDescription =
  "From name to launch. One flow. One team. Branding, websites, e-commerce, email marketing and mobile apps.";
const twitterDescription = "From name to launch. One flow. One team.";
const ogAlt = "Owwwl Agency — From Name To Launch. One Flow. One Team.";

export const viewport: Viewport = {
  themeColor: "#FEFBF6",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://owwwl.agency/"),
  title,
  description,
  applicationName: "Owwwl Agency",
  alternates: {
    canonical: "/",
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Owwwl Agency",
    url: "/",
    title,
    description: ogDescription,
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: ogAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: twitterDescription,
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <SmoothScrollProvider>
          <Grain />
          <Header />
          {children}
          <ComingSoon />
          <BottomNav />
          <ProjectDialog />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
