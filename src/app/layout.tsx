import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Hud from "@/components/Hud";
import SceneCanvas from "@/components/scene/SceneCanvas";
import SmoothScroll from "@/components/SmoothScroll";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · Ryan Gupta" },
  description: SITE_DESCRIPTION,
  applicationName: "Silicon City",
  authors: [{ name: "Ryan Gupta", url: "https://github.com/RyanGupta16" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ryan Gupta · Silicon City",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A neon city built on a silicon die, seven project districts lit up" }],
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#06040a", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body>
        <SmoothScroll />
        <SceneCanvas />
        <Hud />
        {children}
      </body>
    </html>
  );
}
