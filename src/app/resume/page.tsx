import type { Metadata } from "next";
import ResumeSheet from "@/components/ResumeSheet";

export const metadata: Metadata = {
  title: "Résumé",
  description: "Ryan Gupta, software engineer: LLM agents, search & ranking, Python backends. Read it here or download the PDF.",
  alternates: { canonical: "/resume/" },
  openGraph: { url: "/resume/", title: "Résumé · Ryan Gupta", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Ryan Gupta, software engineer" }] },
};

export default function ResumePage() {
  return <ResumeSheet />;
}
