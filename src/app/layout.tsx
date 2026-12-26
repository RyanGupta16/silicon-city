import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import ExploreBar from "@/components/Explore";
import Hud from "@/components/Hud";
import CityLabels from "@/components/scene/CityLabels";
import CityMap from "@/components/scene/CityMap";
import SceneCanvas from "@/components/scene/SceneCanvas";
import SmoothScroll from "@/components/SmoothScroll";
import { profile } from "@/content/profile";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

const sans = Archivo({ variable: "--font-sans-face", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · Ryan Gupta" },
  description: SITE_DESCRIPTION,
  applicationName: "Ryan Gupta",
  authors: [{ name: "Ryan Gupta", url: "https://github.com/RyanGupta16" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ryan Gupta",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Ryan Gupta, software engineer. A processor with its lid lifted, and inside it a city built from source code" }],
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#1f1e1e", colorScheme: "dark" };

// Structured data, so search engines can tie the name to the site and profiles.
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  url: SITE_URL,
  sameAs: [profile.github, profile.linkedin],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Manipal Institute of Technology" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} antialiased`}>
      <body>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-2 focus:text-accent"
        >
          Skip to content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
        <SmoothScroll />
        <SceneCanvas />
        <CityLabels />
        <Hud />
        {children}
        <CityMap />
        <ExploreBar />
      </body>
    </html>
  );
}
