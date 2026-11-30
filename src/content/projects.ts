// Source of truth for portfolio content. Each project is a district on the die.
// Credit rules: on forks / team work, list only Ryan's own contribution.

export type District = {
  name: string; // chip-block name shown in the HUD
  part: string; // part number label
  signature: string; // the district's in-scene motif, tied to what the project does
};

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  period: string;
  district: District;
  summary: string; // 2–3 sentences for the district card
  problem: string;
  built: string[]; // what Ryan built, with specifics
  metrics: { label: string; value: string }[];
  stack: string[];
  credit?: string; // shown when the work was a fork or a team effort
  live?: string;
  repo?: string; // public repos only
  demo?: string; // embeddable live demo, shown on the case study
};

export const projects: Project[] = [
  {
    slug: "recoverops",
    title: "RecoverOps",
    tagline: "Failed-payment recovery that ranks by causal uplift, not recovery probability.",
    period: "Sep 2026",
    district: { name: "Decision Engine", part: "ALU-01", signature: "decision sweep across ranked blocks" },
    summary:
      "An agent that decides which failed payments are worth contacting. Instead of asking “will this customer pay?”, it asks “does contacting them change anything?” and spends messages only where they do.",
    problem:
      "Probability models waste messages on customers who would have paid anyway, and some contacts make things worse by prompting a cancellation. The money is in the persuadable segment, which only a causal model can find.",
    built: [
      "Five CATE estimators (T-, S-, X-, DR-learner and segment priors) trained on a 100k-row randomised experiment and benchmarked on a 20k holdout by PEHE, Qini and τ-correlation; the engine ships the winner",
      "Ranking by expected net value: τ·amount − churn-uplift cost − contact cost, with a paired churn-uplift model pricing what a contact can break",
      "A 12-rule policy gate and a hash-chained audit log, so every decision is cited and verifiable",
      "Live SSE decision stream, sleeping-dog ledger and exception queue in a Next.js console over a FastAPI engine",
      "Razorpay test-mode execution and a Claude Haiku diagnosis fallback grounded in BM25 retrieval; both degrade to labelled mocks without keys",
    ],
    metrics: [
      { label: "Estimators benchmarked", value: "5" },
      { label: "Best Qini (T-learner)", value: "0.196" },
      { label: "Batch decision run", value: "~300 ms" },
      { label: "Policy rules", value: "12" },
    ],
    stack: ["Next.js 16", "FastAPI", "scikit-learn", "Razorpay", "Claude Haiku"],
    live: "https://recoverops-drab.vercel.app",
    repo: "https://github.com/RyanGupta16/RecoverOps",
  },
  {
    slug: "vigileai",
    title: "VigileAI",
    tagline: "AI copilot for pharmacovigilance case processing, built for 21 CFR Part 11.",
    period: "Jul 2026",
    district: { name: "Secure Enclave", part: "SEC-02", signature: "sealed perimeter, audited at every gate" },
    summary:
      "An AI copilot for drug-safety teams: it extracts adverse events from case reports, suggests MedDRA codes and drafts ICSR narratives for human review and e-signature, inside an FDA-grade audit regime.",
    problem:
      "Pharmacovigilance case processing is slow, manual and regulated. Any AI in the loop has to leave a complete, tamper-evident record of who changed what, and a human must sign off.",
    built: [
      "Three AI modules: CaseIntake (extraction), CodeAssist (RAG-based MedDRA coding over an HNSW vector index) and ReportDraft (ICSR narratives)",
      "Append-only audit log written by database triggers on every case mutation, with before/after values",
      "RBAC enforced twice, in API middleware and in Supabase row-level security; soft deletes only",
      "Electronic-signature approval flow and case-number sequencing as database functions",
      "A 30+ page enterprise marketing site, Zod-validated at every API boundary",
    ],
    metrics: [
      { label: "AI modules", value: "3" },
      { label: "Schema migrations", value: "16" },
      { label: "RBAC layers", value: "2" },
      { label: "Compliance target", value: "21 CFR 11" },
    ],
    stack: ["Next.js 15", "Supabase", "PostgreSQL + pgvector", "Claude", "Zod"],
    live: "https://vigileai-navy.vercel.app",
  },
  {
    slug: "echo",
    title: "ECHO",
    tagline: "Simple RNN vs BiRNN vs LSTM vs GRU on TinyStories, running live in your browser.",
    period: "Oct 2026",
    district: { name: "Neural Core", part: "NPU-03", signature: "neurons firing across the core" },
    summary:
      "Four recurrent language models trained under identical conditions and compared on loss, perplexity and the quality of the stories they write. Every trained model runs in the browser through ONNX Runtime Web.",
    problem:
      "Comparisons between sequence models are often unfair: different sizes, data or tuning. ECHO holds everything constant, including a parameter-matched rerun, so the architecture is the only variable.",
    built: [
      "Word-level pipeline on 30k TinyStories (6.2M training windows, 8k vocabulary covering 99.87% of tokens)",
      "Identical training for all four models across 3 seeds, plus a parameter-matched (~4.0M) experiment",
      "Text-quality metrics: GPT-2 perplexity for coherence, MiniLM similarity for consistency, distinct-n and self-BLEU for diversity",
      "Sampling study at five temperatures from the same seeds",
      "In-browser demo: pick a model and a temperature, type a seed, watch it write",
    ],
    metrics: [
      { label: "Best model", value: "GRU" },
      { label: "GRU perplexity", value: "15.97" },
      { label: "Top-5 accuracy", value: "68.3%" },
      { label: "Seeds per model", value: "3" },
    ],
    stack: ["PyTorch", "ONNX Runtime Web", "GPT-2 eval", "MiniLM"],
    live: "https://ryangupta16.github.io/ECHO/",
    demo: "https://ryangupta16.github.io/ECHO/",
    repo: "https://github.com/RyanGupta16/ECHO",
  },
  {
    slug: "mark-xlvii",
    title: "MARK XLVII",
    tagline: "A basic open-source voice assistant, forked and rebuilt into a JARVIS that works in a real room.",
    period: "Oct 2026",
    district: { name: "Audio / Sensor Hub", part: "ASH-04", signature: "sound waves rippling out from the hub" },
    summary:
      "I forked FatihMakes' open-source MARK XLVII, a basic base model that was half broken as received, and rebuilt it into an assistant I use every day: real speech detection, a wake word tuned on a real room, a voice launcher, eight new function-calling tools and an Iron Man–style HUD.",
    problem:
      "The base model couldn't tell speech from noise. Its loudness detector read a 60 Hz mains hum as 100% voiced, so it woke on an empty room and hallucinated transcripts; its wake word was tuned on synthesised speech, and a model it depended on had already been retired.",
    built: [
      "Silero VAD in place of the RMS loudness test, with the 0.70 threshold set by sweeping real speech against four noise types: broadband-noise leak-through fell from 93% to 0%",
      "Wake-word gating tuned from real room logs, plus an offline \"Jarvis, wake up\" launcher (Vosk) that starts it fullscreen",
      "A schema-plus-handler tool registry replacing a 450-line literal and a 24-branch if/elif, carrying 8 new function-calling tools: Calendar, Notes, Reminders, Mail, Spotlight search, a cross-session document workbench with undo, a live article reader and a JobPilot bridge",
      "Retry and model-fallback chains, so an overloaded or retired Gemini model no longer kills the session",
      "Vision streamed as camera frames instead of injected user turns, a rebuilt HUD driven by real telemetry, and the project's first tests",
    ],
    metrics: [
      { label: "Noise leak-through", value: "93% → 0%" },
      { label: "New tools", value: "8" },
      { label: "Room audio filtered", value: "76%" },
    ],
    stack: ["Python", "Gemini Live API", "Silero VAD", "openWakeWord", "Vosk", "AppleScript"],
    credit:
      "Fork of FatihMakes' open-source MARK XLVII, a basic base model. Everything listed here is my work, built on top of the original code.",
    repo: "https://github.com/RyanGupta16/Mark-XLVII",
  },
  {
    slug: "nexus",
    title: "NEXUS",
    tagline: "A social platform for gamers: clips, live streams, squads and ranked play.",
    period: "Mar – Apr 2026",
    district: { name: "Media Engine", part: "MED-05", signature: "video frames streaming up the towers" },
    summary:
      "A full social platform for gamers: upload clips and videos, go live, join communities and squads, find players and climb ranked. Media goes straight from the browser to object storage and plays back over HLS.",
    problem:
      "Video is the heaviest thing a social app handles. Routing uploads through the app server is slow and expensive, and playback needs adaptive streaming to feel instant.",
    built: [
      "Direct-to-storage uploads to Cloudflare R2 with presigned and multipart URLs",
      "HLS playback with hls.js for clips, videos and live streams",
      "Live-stream lifecycle API: register, check, mark active, end",
      "Communities, squads, find-players, ranked, trending, inbox and notifications on Supabase",
    ],
    metrics: [
      { label: "Upload path", value: "browser → R2" },
      { label: "Playback", value: "HLS" },
      { label: "Feature areas", value: "12" },
    ],
    stack: ["Next.js", "Supabase", "Cloudflare R2", "hls.js", "AWS S3 SDK"],
    live: "https://www.nexusgame.buzz",
  },
  {
    slug: "hughes-oneweb",
    title: "Hughes OneWeb Portal",
    tagline: "Operations portal for OneWeb satellite terminals, built during my Hughes internship.",
    period: "Jun – Jul 2026",
    district: { name: "RF / Baseband Modem", part: "RF-06", signature: "radar sweep over the modem" },
    summary:
      "A single window for Hughes staff and their customers into OneWeb satellite terminals: live operations dashboard, device management, per-terminal performance history, data-consumption reports and live alerts.",
    problem:
      "Terminal information was spread across systems, and reporting was manual. Customers needed self-service access to only their own terminals and usage.",
    built: [
      "Live operations dashboard with terminal counts and a site map",
      "Searchable device list with server-side sorting and paging",
      "Per-terminal pages: signal quality, throughput, traffic and availability charts, plus an online/offline status timeline",
      "Monthly and daily consumption reports with CSV export; usage alerts pushed live over STOMP",
      "Role- and group-scoped access, shipped as a two-stage Docker image served by Nginx",
    ],
    metrics: [
      { label: "Internship", value: "5 weeks" },
      { label: "Live alerts", value: "STOMP" },
      { label: "Deploy", value: "Docker + Nginx" },
    ],
    stack: ["React", "TypeScript", "Redux Toolkit", "Vite", "STOMP"],
    credit:
      "Internship at Hughes Communications India, 8 Jun – 7 Jul 2026. I built the frontend, starting from the TailAdmin template; the Spring Boot backend was built by the Hughes team.",
  },
  {
    slug: "placementiq",
    title: "PlacementIQ",
    tagline: "Campus placement platform with AI resume analysis and mock interviews. The first one.",
    period: "Dec 2025 – Jan 2026",
    district: { name: "Boot ROM", part: "ROM-07", signature: "the boot sequence, lighting up in order" },
    summary:
      "A placement platform for students and placement cells: apply to drives, get AI feedback on your resume against a job description, practise mock interviews, and let admins export applicants in one click.",
    problem:
      "Placement cells run on spreadsheets and email, and students get no feedback on why their resume isn't landing.",
    built: [
      "Resume analysis with Gemini via a Supabase Edge Function: keyword gaps and concrete fixes against a job description",
      "AI mock-interview edge function",
      "Student and admin roles with separate auth flows and an admin dashboard",
      "One-click Excel export of applicants for each drive",
    ],
    metrics: [
      { label: "Edge functions", value: "3" },
      { label: "Roles", value: "student · admin" },
    ],
    stack: ["React", "Vite", "Supabase Edge Functions", "Gemini"],
    credit: "Co-founded with Krish Uppal.",
    repo: "https://github.com/RyanGupta16/Placement-connect",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
