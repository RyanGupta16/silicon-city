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
      "An agent that decides which failed payments are worth contacting. Instead of asking “will this customer pay?”, it asks “does contacting them change anything?” and spends messages only where they do. Built for the Razorpay AI Buildathon.",
    problem:
      "Probability models waste messages on customers who would have paid anyway, and some contacts make things worse by prompting a cancellation. The money is in the persuadable segment, which only a causal model can find.",
    built: [
      "Five CATE estimators (T-, S-, X-, DR-learner and segment priors) trained on a 100k-row randomised experiment and benchmarked on a 20k holdout by PEHE, Qini and τ-correlation; the X-learner scored best (Qini 0.187, against 0.151 for hand-set segment priors)",
      "Ranking by expected net value: τ·amount − churn-uplift cost − contact cost, with a paired churn-uplift model pricing what a contact can break",
      "A 29-rule policy gate (18 of the rules cite the regulation they enforce) and a hash-chained audit log, so every decision is cited and verifiable",
      "Live SSE decision stream, sleeping-dog ledger and exception queue in a Next.js console over a FastAPI engine",
      "Razorpay test-mode execution and a Claude Haiku diagnosis fallback grounded in BM25 retrieval; both degrade to labelled mocks without keys",
    ],
    metrics: [
      { label: "Estimators benchmarked", value: "5" },
      { label: "Best Qini (X-learner)", value: "0.187" },
      { label: "Batch decision run", value: "~300 ms" },
      { label: "Policy rules", value: "29" },
    ],
    stack: ["Next.js 16", "FastAPI", "scikit-learn", "Razorpay", "Claude Haiku"],
    live: "https://recoverops-drab.vercel.app",
    repo: "https://github.com/RyanGupta16/RecoverOps",
  },
  {
    slug: "vigileai",
    title: "VigileAI",
    tagline: "AI copilot for pharmacovigilance case processing, built for 21 CFR Part 11.",
    period: "Jun 2026 – Present",
    district: { name: "Secure Enclave", part: "SEC-02", signature: "sealed perimeter, audited at every gate" },
    summary:
      "An AI copilot for drug-safety teams: it extracts adverse events from case reports, suggests MedDRA codes and drafts ICSR narratives for human review and e-signature, inside an FDA-grade audit regime.",
    problem:
      "Pharmacovigilance case processing is slow, manual and regulated. Any AI in the loop has to leave a complete, tamper-evident record of who changed what, and a human must sign off.",
    built: [
      "Three Claude-powered modules: CaseIntake extracts 20+ ICH E2B fields with confidence scores, CodeAssist suggests MedDRA codes by semantic search (pgvector, HNSW), and ReportDraft writes ICSR narratives for human approval",
      "Append-only audit log written by database triggers on every case mutation, with before/after values",
      "Five-role RBAC enforced twice, in API middleware and in Supabase row-level security, on a multi-tenant schema; soft deletes only",
      "Electronic-signature approval flow and case-number sequencing as database functions",
      "A 30+ page enterprise marketing site, Zod-validated at every API boundary",
      "Tested on 20 synthetic reports against a 625-term stand-in dictionary, since the full MedDRA dictionary needs a licence: 556 of 560 fields extracted correctly in the lowest of three runs, and the right term in the top 3 for 19 of 20 events",
    ],
    metrics: [
      { label: "Fields correct (synthetic test)", value: "556 / 560" },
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
    title: "MARK XLVII × JobPilot",
    tagline: "An 11-agent AI system that runs my job search every morning, and the JARVIS voice assistant I command it with.",
    period: "Oct 2026 – Present",
    district: { name: "Agent Core", part: "AGT-04", signature: "sound waves rippling out from the agent core" },
    summary:
      "This is how I use AI in my own life. JobPilot runs my job search: every morning at 9, eleven agents scan 200+ job boards, vet each company, score every role against my resume, tailor and submit applications, and sort my inbox. MARK XLVII, a JARVIS I rebuilt from a basic open-source assistant, is the voice on top: I ask \"how's the job hunt?\" and it tells me.",
    problem:
      "A serious job search is a full-time job: hundreds of boards, scam listings, a tailored resume for every role and an inbox to watch. I wanted AI doing that grind every single day, reliably and without inventing anything, so my own time goes to interviews and building.",
    built: [
      "JobPilot: 11 cooperating agents (Hunter, Verifier, Intel, Scorer, Tailor, Writer, Form Filler, Calendar, Outreach, Mailer, Strategist) in ~5.5K lines of Python, scheduled by launchd, run headless on Claude Code and backed by a 15-table SQLite schema",
      "Verify before spending: cross-source dedup merged 223 postings, and scam-language checks plus web-researched vetting of 365 companies blocked 76 fake listings before a single scoring call",
      "Claude scores every role 0–100 through JSON-schema structured outputs, with hard eligibility rules and a one-line reason for each score; of 1,073 roles scored, just 14 cleared the bar for automatic applications, and the rest go to a review queue or get dropped",
      "A tailored resume and cover letter for every shortlisted role (83 packets so far), guarded by a deterministic fabrication check and an AI-judge critique loop; Playwright then fills and submits Greenhouse, Lever, Ashby and Internshala forms end to end",
      "Inbox intelligence: 1,046 emails triaged automatically, with interviews and assessments turned into Calendar events and Reminders, and a live FastAPI control panel that updates within 2 seconds of every action",
      "MARK XLVII: rebuilt a basic open-source voice assistant into my daily driver with Silero VAD (noise leak-through 93% → 0%), real-room wake-word tuning and 8 new function-calling tools, including the JobPilot bridge that speaks my daily job report",
    ],
    metrics: [
      { label: "Roles screened", value: "1,597" },
      { label: "AI agents", value: "11" },
      { label: "Daily runs so far", value: "37" },
    ],
    stack: ["Python", "Claude Code (headless)", "Structured outputs", "Playwright", "FastAPI", "SQLite", "Gemini Live API", "Silero VAD"],
    credit:
      "JobPilot is entirely my own work. MARK XLVII is a fork of FatihMakes' open-source base model; everything listed for it is what I built on top.",
    repo: "https://github.com/RyanGupta16/Mark-XLVII",
  },
  {
    slug: "nexus",
    title: "NEXUS",
    tagline: "A social platform for gamers: clips, live streams, squads and ranked play.",
    period: "Jan 2026 – Present",
    district: { name: "Media Engine", part: "MED-05", signature: "video frames streaming up the towers" },
    summary:
      "A social platform for gamers that I built solo and shipped live: upload clips and videos, go live, join communities and squads, find players and climb ranked. Media goes straight from the browser to object storage and plays back over HLS.",
    problem:
      "Video is the heaviest thing a social app handles. Routing uploads through the app server is slow and expensive, and playback needs adaptive streaming to feel instant.",
    built: [
      "Direct-to-storage uploads to Cloudflare R2 with presigned and multipart URLs",
      "HLS playback with hls.js for clips, videos and live streams",
      "Live-stream lifecycle API: register, check, mark active, end",
      "Communities, squads, find-players, ranked, trending, DMs and notifications on Supabase: 34 pages over a 24-table schema with row-level security on every table",
    ],
    metrics: [
      { label: "Pages", value: "34" },
      { label: "Tables behind RLS", value: "24" },
      { label: "Upload path", value: "browser → R2" },
      { label: "Playback", value: "HLS" },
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
      "Monthly and daily consumption reports with CSV export, and usage and state-change alerts pushed live over STOMP/WebSockets, each enriched so it names its terminal and links straight to it",
      "Role- and group-scoped access, plus the backend access spec (JWT-scoped groups, IDOR checks) I wrote for the Spring Boot team",
      "Shipped as a two-stage Docker image served by Nginx, delivered in five weeks working AI-first with Claude Code",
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
    tagline: "My first shipped product: a campus placement platform with AI resume feedback and mock interviews.",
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
