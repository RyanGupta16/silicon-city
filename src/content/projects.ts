// Source of truth for portfolio content. Each project is a district on the die.
// Credit rules: on forks / team work, list only Ryan's own contribution.

export type District = {
  name: string; // chip-block name shown in the HUD
  part: string; // part number label
  role: string; // why this block fits the project
};

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  period: string;
  district: District;
  stack: string[];
  highlights: string[];
  credit?: string; // shown when the work was a fork or a team effort
  links: { label: string; href: string }[];
};

export const projects: Project[] = [
  {
    slug: "recoverops",
    title: "RecoverOps",
    tagline: "Causal-uplift recovery for failed payments.",
    period: "Sep 2026",
    district: { name: "Decision Engine", part: "ALU-01", role: "causal-uplift ranking, policy gate" },
    stack: ["Next.js 16", "FastAPI", "Python"],
    highlights: [
      "Ranks recovery actions by causal uplift instead of raw success rate",
      "Policy gate decides which actions are allowed to run",
    ],
    links: [{ label: "GitHub", href: "https://github.com/RyanGupta16/RecoverOps" }],
  },
  {
    slug: "vigileai",
    title: "VigileAI",
    tagline: "Pharmacovigilance AI copilot.",
    period: "Jul 2026",
    district: { name: "Secure Enclave", part: "SEC-02", role: "21 CFR Part 11, audit triggers, e-signatures" },
    stack: ["Next.js 15", "Supabase", "Claude"],
    highlights: [
      "Built around 21 CFR Part 11 compliance",
      "Database audit triggers and e-signatures",
    ],
    links: [{ label: "GitHub", href: "https://github.com/RyanGupta16/vigiledev" }],
  },
  {
    slug: "echo",
    title: "ECHO",
    tagline: "RNN, BiRNN, LSTM and GRU on TinyStories, running in your browser.",
    period: "Oct 2026",
    district: { name: "Neural Core", part: "NPU-03", role: "sequence models, live ONNX inference" },
    stack: ["PyTorch", "ONNX Runtime Web", "TinyStories"],
    highlights: [
      "Four recurrent architectures trained and compared under the same conditions",
      "Models exported to ONNX and run live in the browser",
    ],
    links: [
      { label: "Live demo", href: "https://ryangupta16.github.io/ECHO" },
      { label: "GitHub", href: "https://github.com/RyanGupta16/ECHO" },
    ],
  },
  {
    slug: "mark-xlvii",
    title: "MARK XLVII",
    tagline: "Voice assistant: wake word, voice activity detection, vision, HUD.",
    period: "Oct 2026",
    district: { name: "Audio / Sensor Hub", part: "ASH-04", role: "wake word, VAD, vision" },
    stack: ["Python", "Silero VAD"],
    highlights: [
      "Wake-word activation",
      "Silero VAD for speech detection",
      "Unified the vision pipeline",
      "HUD",
    ],
    credit: "Fork of FatihMakes' open-source assistant. Ryan's work: 11 commits covering the items above.",
    links: [],
  },
  {
    slug: "nexus",
    title: "NEXUS",
    tagline: "Social platform for gamers.",
    period: "Mar – Apr 2026",
    district: { name: "Media Engine", part: "MED-05", role: "video pipeline, HLS, R2 uploads" },
    stack: ["Next.js", "Supabase", "Cloudflare R2"],
    highlights: ["Video pipeline with HLS playback", "Uploads to Cloudflare R2"],
    links: [{ label: "GitHub", href: "https://github.com/RyanGupta16/nexus" }],
  },
  {
    slug: "hughes-oneweb",
    title: "Hughes OneWeb Portal",
    tagline: "Satellite terminal portal, built during an internship at Hughes.",
    period: "Jun – Jul 2026",
    district: { name: "RF / Baseband Modem", part: "RF-06", role: "satellite terminals" },
    stack: ["React", "TailAdmin"],
    highlights: ["Frontend for managing OneWeb satellite terminals"],
    credit: "Internship, 8 Jun – 7 Jul 2026. Ryan built the frontend, starting from the TailAdmin template; the Spring Boot backend was built by the Hughes team.",
    links: [],
  },
  {
    slug: "placementiq",
    title: "PlacementIQ",
    tagline: "Campus placement platform. The first one.",
    period: "Dec 2025 – Jan 2026",
    district: { name: "Boot ROM", part: "ROM-07", role: "the first project, where it all started" },
    stack: ["React", "Vite", "Supabase Edge Functions", "Gemini"],
    highlights: ["Supabase edge functions with Gemini"],
    credit: "Co-founded with Krish Uppal.",
    links: [],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
