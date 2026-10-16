import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Hud from "@/components/Hud";
import SceneCanvas from "@/components/scene/SceneCanvas";
import SmoothScroll from "@/components/SmoothScroll";
import "./globals.css";

// Fonts are placeholders until the M2 design pass.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ryan Gupta — Silicon City",
  description: "Portfolio of Ryan Gupta. Every project is a district on the die.",
};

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
