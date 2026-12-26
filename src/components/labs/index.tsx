import type { ComponentType } from "react";
import AlertLab from "./AlertLab";
import AuditLab from "./AuditLab";
import FunnelLab from "./FunnelLab";
import KeywordLab from "./KeywordLab";
import SamplingLab from "./SamplingLab";
import UpliftLab from "./UpliftLab";
import UploadLab from "./UploadLab";

// One hands-on experiment per project: the idea behind it, small enough to play with. `note` says what is real.
export const labs: Record<string, { title: string; intro: string; note: string; Lab: ComponentType }> = {
  recoverops: {
    title: "Who should you message?",
    intro: "Nine failed payments and only a few messages to send. Switch the ranking rule and see what each choice earns.",
    note: "Made-up customers. The engine estimates these numbers with causal models trained on a 100k-row experiment.",
    Lab: UpliftLab,
  },
  vigileai: {
    title: "Try to change it without a trace",
    intro: "Edit this drug-safety case, delete it, or go after the log itself.",
    note: "A small model of the rule. In VigileAI, database triggers write the log, so the app can't skip it.",
    Lab: AuditLab,
  },
  echo: {
    title: "Turn up the temperature",
    intro: "A language model scores every possible next word. Temperature decides how adventurous it is when it picks one.",
    note: "Example scores, real sampling maths. The trained models are further down this page.",
    Lab: SamplingLab,
  },
  "mark-xlvii": {
    title: "1,804 roles in, 260 worth a look",
    intro: "Every dot is a real job posting JobPilot found. Step through what it did with them.",
    note: "Real totals, 25 October to 22 December 2026. Which dot is which is random.",
    Lab: FunnelLab,
  },
  nexus: {
    title: "Where should the video go?",
    intro: "The simple design sends uploads through your own server. Watch what that costs as more people join in.",
    note: "A simplified model that counts video traffic only.",
    Lab: UploadLab,
  },
  "hughes-oneweb": {
    title: "What just happened?",
    intro: "Satellite terminals send very short messages. Compare what arrives with what an operator needs to read.",
    note: "Made-up terminals and events.",
    Lab: AlertLab,
  },
  placementiq: {
    title: "What is your résumé missing?",
    intro: "Paste your own text. It stays in your browser.",
    note: "A plain word match. PlacementIQ asks Gemini, which also suggests how to fix the gaps.",
    Lab: KeywordLab,
  },
};
