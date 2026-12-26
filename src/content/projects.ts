// Source of truth for portfolio content. Each project is a district of the city.
// Credit rules: on forks / team work, list only Ryan's own contribution.

export type Project = {
  slug: string;
  title: string;
  kind: string; // what it is, in two or three words
  tagline: string;
  period: string;
  summary: string; // two or three sentences, shown beside the project's district
  problem: string;
  built: string[]; // what Ryan built, with specifics
  metrics: { value: string; label: string }[]; // the first three stand beside its district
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
    kind: "Payments and causal ML",
    tagline: "Finds the failed payments that a message can win back.",
    period: "Sep 2026",
    summary:
      "Most recovery tools ask who is likely to pay. RecoverOps asks who will pay only if someone writes to them, and contacts just those customers. I\u00a0built it for the Razorpay AI Buildathon.",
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
      { value: "100,000", label: "rows in the experiment" },
      { value: "29", label: "policy rules before any message" },
      { value: "~300 ms", label: "to decide a full batch" },
      { value: "0.187", label: "best Qini score of five estimators" },
    ],
    stack: ["Next.js 16", "FastAPI", "scikit-learn", "Razorpay", "Claude Haiku"],
    live: "https://recoverops-drab.vercel.app",
    repo: "https://github.com/RyanGupta16/RecoverOps",
  },
  {
    slug: "vigileai",
    title: "VigileAI",
    kind: "AI for drug safety",
    tagline: "Turns a side-effect report into a coded, drafted case that a person signs.",
    period: "Jun 2026 – Present",
    summary:
      "It reads the report, pulls out the fields regulators need, suggests the medical codes and writes the first draft of the narrative. A reviewer signs every case, and the database records every change.",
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
      { value: "556 / 560", label: "fields correct in a synthetic test" },
      { value: "5", label: "user roles, checked in the app and database" },
      { value: "21 CFR 11", label: "the FDA rule it is designed around" },
      { value: "20", label: "schema migrations" },
    ],
    stack: ["Next.js 15", "Supabase", "PostgreSQL + pgvector", "Claude", "Zod"],
    live: "https://vigileai-navy.vercel.app",
  },
  {
    slug: "echo",
    title: "ECHO",
    kind: "Small language models",
    tagline: "Four small language models, trained the same way, so only the architecture differs.",
    period: "Oct 2026",
    summary:
      "An RNN, a bidirectional RNN, an LSTM and a GRU, each trained on 30,000 short stories. The GRU scored best. All four run in your browser through ONNX Runtime Web, with no server behind them.",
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
      { value: "15.97", label: "test perplexity for the GRU, the best of four" },
      { value: "68.3%", label: "top-5 accuracy for the GRU" },
      { value: "3", label: "seeds for every model" },
      { value: "30,000", label: "training stories" },
    ],
    stack: ["PyTorch", "ONNX Runtime Web", "GPT-2 eval", "MiniLM"],
    live: "https://ryangupta16.github.io/ECHO/",
    demo: "https://ryangupta16.github.io/ECHO/",
    repo: "https://github.com/RyanGupta16/ECHO",
  },
  {
    slug: "mark-xlvii",
    title: "MARK XLVII × JobPilot",
    kind: "AI agents and voice",
    tagline: "Eleven agents that ran my own job search, and a voice assistant that reported back.",
    period: "Oct – Dec 2026",
    summary:
      "JobPilot searched about 120 company job boards and sites like LinkedIn and Internshala, blocked fake listings, scored each role against my résumé and wrote tailored applications. MARK XLVII is an open-source voice assistant I rebuilt, so I could ask it how the search was going.",
    problem:
      "A serious job search is a full-time job: hundreds of boards, scam listings, a tailored résumé for every role and an inbox to watch. I\u00a0wanted AI to do that work reliably and without inventing anything, so my own time could go to interviews and building.",
    built: [
      "JobPilot: 11 cooperating agents (Hunter, Verifier, Intel, Scorer, Tailor, Writer, Form Filler, Calendar, Outreach, Mailer, Strategist) in ~5.5K lines of Python, scheduled by launchd, run headless on Claude Code and backed by a 15-table SQLite schema",
      "Checks before spending: matching postings across boards merged 260 duplicates, and scam-language checks plus web research on 453 companies blocked 96 fake listings before any scoring call",
      "Claude scored every role from 0 to 100 through JSON-schema structured outputs, with hard eligibility rules and a one-line reason for each score; 260 of the 1,438 roles it scored reached the bar of 60",
      "Tailored résumés and cover letters for 106 roles, guarded by a deterministic fabrication check and an AI-judge critique loop, with Playwright filling in Greenhouse, Lever, Ashby and Internshala forms; 18 applications went out",
      "An inbox agent that sorted 1,371 emails and turned interviews and assessments into calendar events and reminders, with a FastAPI control panel that updated within 2 seconds of every action",
      "MARK XLVII: rebuilt a basic open-source voice assistant into my daily driver with Silero VAD (noise leak-through 93% → 0%), real-room wake-word tuning and 8 new function-calling tools, including the JobPilot bridge that speaks my daily job report",
    ],
    metrics: [
      { value: "1,804", label: "roles found" },
      { value: "96", label: "fake listings blocked" },
      { value: "47", label: "runs in two months" },
      { value: "260", label: "roles that reached the bar" },
    ],
    stack: ["Python", "Claude Code (headless)", "Structured outputs", "Playwright", "FastAPI", "SQLite", "Gemini Live API", "Silero VAD"],
    credit:
      "JobPilot is entirely my own work; its totals cover 25 October to 22 December 2026. MARK XLVII is built on FatihMakes' open-source assistant, and everything listed for it is what I added.",
    repo: "https://github.com/RyanGupta16/Mark-XLVII",
  },
  {
    slug: "nexus",
    title: "NEXUS",
    kind: "Social video platform",
    tagline: "A social platform for gamers: clips, live streams, squads and ranked play.",
    period: "Jan 2026 – Present",
    summary:
      "I built it alone, and it is live. Video goes straight from the browser to storage and plays in pieces, so the app server never carries it.",
    problem:
      "Video is the heaviest thing a social app handles. Routing uploads through the app server is slow and expensive, and playback needs adaptive streaming to feel instant.",
    built: [
      "Direct-to-storage uploads to Cloudflare R2 with presigned and multipart URLs",
      "HLS playback with hls.js for clips, videos and live streams",
      "Live-stream lifecycle API: register, check, mark active, end",
      "Communities, squads, find-players, ranked, trending, DMs and notifications on Supabase: 33 pages over a 24-table schema with row-level security on every table",
    ],
    metrics: [
      { value: "33", label: "pages" },
      { value: "24", label: "tables, all behind row-level security" },
      { value: "HLS", label: "playback for clips and streams" },
      { value: "R2", label: "direct uploads from the browser" },
    ],
    stack: ["Next.js", "Supabase", "Cloudflare R2", "hls.js", "AWS S3 SDK"],
    live: "https://www.nexusgame.buzz",
  },
  {
    slug: "hughes-oneweb",
    title: "Hughes OneWeb Portal",
    kind: "Satellite operations",
    tagline: "One portal for every OneWeb satellite terminal a team looks after.",
    period: "Jun – Jul 2026",
    summary:
      "I built the frontend during a one-month internship: a live dashboard, signal and traffic history, usage reports, and alerts as they happen. I\u00a0also wrote the access rules the backend team worked from.",
    problem:
      "Terminal information was spread across systems, and reporting was manual. Customers needed self-service access to only their own terminals and usage.",
    built: [
      "Live operations dashboard with terminal counts and a site map",
      "Searchable device list with server-side sorting and paging",
      "Per-terminal pages: signal quality, throughput, traffic and availability charts, plus an online/offline status timeline",
      "Monthly and daily consumption reports with CSV export, and usage and state-change alerts pushed live over STOMP/WebSockets, each enriched so it names its terminal and links straight to it",
      "Role- and group-scoped access, plus the backend access spec (JWT-scoped groups, IDOR checks) I wrote for the Spring Boot team",
      "Delivered as a two-stage Docker image served by Nginx, working AI-first with Claude Code throughout",
    ],
    metrics: [
      { value: "1 month", label: "from start to delivery" },
      { value: "4", label: "kinds of history for each terminal" },
      { value: "Live", label: "alerts over STOMP" },
      { value: "Docker", label: "image, served by Nginx" },
    ],
    stack: ["React", "TypeScript", "Redux Toolkit", "Vite", "STOMP"],
    credit:
      "Internship at Hughes Communications India, 8 Jun – 7 Jul 2026. I\u00a0built the frontend, starting from the TailAdmin template; the Spring Boot backend was built by the Hughes team.",
  },
  {
    slug: "placementiq",
    title: "PlacementIQ",
    kind: "Campus placements",
    tagline: "My first product: campus placements, with AI résumé feedback and mock interviews.",
    period: "Dec 2025 – Jan 2026",
    summary:
      "Students apply to drives, check their résumé against a job description and practise interviews with an AI. The placement cell runs its drives in the same place. I\u00a0co-founded it with Krish Uppal.",
    problem:
      "Placement cells run on spreadsheets and email, and students get no feedback on why their résumé isn't landing.",
    built: [
      "Résumé analysis with Gemini via a Supabase Edge Function: keyword gaps and concrete fixes against a job description",
      "AI mock-interview edge function",
      "Student and admin roles with separate auth flows and an admin dashboard",
      "One-click Excel export of applicants for each drive",
    ],
    metrics: [
      { value: "3", label: "edge functions: résumé, interview, export" },
      { value: "2", label: "sides, students and placement cells" },
      { value: "1 click", label: "to export a drive to Excel" },
    ],
    stack: ["React", "Vite", "Supabase Edge Functions", "Gemini"],
    credit: "Co-founded with Krish Uppal.",
    repo: "https://github.com/RyanGupta16/Placement-connect",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
