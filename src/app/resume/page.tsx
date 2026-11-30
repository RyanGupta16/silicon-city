import type { Metadata } from "next";
import ResumeSheet from "@/components/ResumeSheet";

export const metadata: Metadata = {
  title: "Résumé",
  description: "Ryan Gupta, software engineer: LLM agents, search & ranking, Python backends. Read the datasheet or download the PDF.",
  alternates: { canonical: "/resume/" },
  openGraph: { url: "/resume/", title: "Résumé · Ryan Gupta", images: ["/og.jpg"] },
};

export default function ResumePage() {
  return <ResumeSheet />;
}
