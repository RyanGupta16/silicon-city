// Résumé content, transcribed from public/Ryan_Gupta_Resume.pdf (keep the two in sync when the PDF changes).
// `**text**` marks the phrases bolded in the PDF; the datasheet renders them highlighted.
// `district` links an entry to its case study on the die.

export const RESUME_PDF = "/Ryan_Gupta_Resume.pdf";
export const RESUME_REV = "REV 2026.11";

export type ResumeEntry = {
  title: string;
  org?: string;
  role?: string;
  stack: string;
  dates: string;
  place?: string;
  note?: string;
  district?: string; // project slug
  bullets: string[];
};

export const resume = {
  name: "Ryan Gupta",
  headline: "Software Engineer",
  focus: ["LLM Agents", "Search & Ranking", "Python Backends"],
  location: "Gurugram, India",
  email: "ryan.gupta2005@gmail.com",
  linkedin: "https://linkedin.com/in/ryangupta16",
  github: "https://github.com/RyanGupta16",
  available: "Available now · on-site in Gurugram, open to relocation and remote",

  summary:
    "Final-year B.Tech student at MIT Manipal (2027) who builds **LLM agents** end to end. Built **JobPilot**, a daily multi-agent pipeline that finds, verifies, ranks and explains job matches from 200+ boards with Claude **structured outputs** and an **LLM-judge eval** loop; also shipped **RAG** over pgvector, causal ranking, and **Python (FastAPI) and TypeScript backends**.",

  education: [
    {
      school: "Manipal Institute of Technology, Manipal",
      detail: "B.Tech, Computer and Communication Engineering",
      dates: "Aug 2023 – Jul 2027",
    },
    { school: "Amity International School, New Delhi", detail: "CBSE Class XII 93% · Class X 95%", dates: "" },
  ],

  experience: [
    {
      title: "Hughes Communications India",
      org: "Hughes Network Systems × Bharti Airtel JV",
      role: "Software Development Engineer Intern, AI Integration",
      stack: "React, TypeScript, Redux Toolkit, STOMP, Docker, Nginx",
      dates: "Jun 2026 – Jul 2026",
      place: "Gurugram, India",
      district: "hughes-oneweb",
      bullets: [
        "Built the frontend of an operations portal for **OneWeb LEO satellite terminals**: live dashboard with a site map, server-side paged device search, and per-terminal signal, throughput, traffic and availability history.",
        "Pushed usage and state-change alerts live over **STOMP/WebSockets**, enriching sparse events with cached terminal lookups so every alert names its device and deep-links to it; wrote the backend access spec (JWT-scoped groups, IDOR checks) for the Spring Boot team.",
        "Shipped it as a **two-stage Docker image** (Node build, Nginx runtime) pinned to linux/amd64 for x86 hosts, with SPA routing and immutable asset caching; delivered in 5 weeks working AI-first with **Claude Code** as an agentic pair-programmer.",
      ],
    },
    {
      title: "VigileAI",
      org: "AI Copilot for Pharmacovigilance",
      role: "Founder & Lead Engineer",
      stack: "Claude API, RAG, Supabase pgvector, Next.js, TypeScript, PostgreSQL",
      dates: "Jun 2026 – Present",
      district: "vigileai",
      bullets: [
        "Three-stage Claude pipeline from adverse-event PDFs to regulator-ready drafts: **JSON-structured extraction of 20+ ICH E2B fields** with confidence scores, **RAG MedDRA coding** via pgvector **semantic search** (tested on a 625-term stand-in dictionary: right term in the top 3 for 19 of 20 synthetic events), and ICSR narratives behind human approval.",
        "Designed a **multi-tenant PostgreSQL schema** (15+ tables, 16 migrations) with five-role RBAC enforced in API middleware and Row Level Security, plus an append-only audit log written by database triggers for **FDA 21 CFR Part 11**.",
      ],
    },
  ] satisfies ResumeEntry[],

  projects: [
    {
      title: "JobPilot",
      org: "End-to-End Multi-Agent Job Recommender & Application Pipeline",
      stack: "Python, Claude (headless Claude Code), JSON-schema structured outputs, FastAPI, SQLite, Playwright",
      note: "runs daily on launchd",
      dates: "Oct 2026 – Present",
      district: "mark-xlvii",
      bullets: [
        "Built **11 cooperating agents** (~5.5K lines of Python) that hunt, verify, rank, tailor and apply daily; in its first 30 days (31 runs) it ingested **1,366 postings from 623 companies** across 200+ Greenhouse/Lever/Ashby boards, LinkedIn, Internshala and YC.",
        "Verifies before it ranks: cross-source **dedup** (170 merged), scam-language and dead-posting checks, and cached Claude + web-search **company vetting** (335 firms) rejected **64 fake listings** before any scoring spend.",
        "**Ranks** every verified role 0–100 for personal fit via **Claude structured outputs** (hard eligibility rules, pay normalisation, a one-line reason per match) in batches of 12 on 4 workers; only **129 of 773** scored roles (17%) cleared the fit floor.",
        "Tailors each application with JD-keyword coverage, a **deterministic fabrication guard** (strips numbers and skills absent from the base resume) and an **LLM-judge rubric** whose fixes loop back into regeneration; 15-table SQLite schema, FastAPI panel.",
      ],
    },
    {
      title: "JARVIS",
      org: "Voice Agent with Tool Use",
      stack: "Python, Gemini Live API, Silero VAD",
      note: "my work on the open-source MARK XLVII",
      dates: "Oct 2026",
      district: "mark-xlvii",
      bullets: [
        "Took a Gemini Live voice assistant from broken to daily use: replaced an RMS loudness gate with **Silero VAD** and set its 0.70 threshold by sweeping real speech against four noise types (vs 0.50: broadband-noise leak-through 93% to 0%, speech retention 92% to 91%).",
        "Added a schema-plus-handler **tool registry** and **8 function-calling tools** (Calendar, Notes, Reminders and Mail via AppleScript, Spotlight search, a cross-session document workbench with undo, a live article reader, a JobPilot bridge), with retry and model-fallback chains.",
      ],
    },
    {
      title: "RecoverOps",
      org: "Causal-Uplift Ranking Agent for Failed Payments",
      stack: "FastAPI, scikit-learn, Next.js",
      note: "Razorpay AI Buildathon",
      dates: "Sep 2026",
      district: "recoverops",
      bullets: [
        "**Ranks** failed payments by expected net value (uplift × amount, minus churn and contact cost), not recovery probability; **benchmarked 5 CATE estimators** on a 100k-row randomised experiment; the X-learner scored best (Qini 0.187).",
        "FastAPI engine with a 29-rule compliance gate, a hash-chained audit log and a **BM25-grounded** Claude Haiku diagnosis fallback.",
      ],
    },
    {
      title: "Nexus",
      org: "Social Gaming Platform",
      stack: "Next.js 16, TypeScript, Supabase, Cloudflare R2",
      note: "live at nexusgame.buzz",
      dates: "Jan 2026 – Present",
      district: "nexus",
      bullets: [
        "Solo-built **live** platform (34 pages) for clips, streams, squads and DMs: R2 multipart uploads, HLS playback, **24-table RLS schema**.",
      ],
    },
  ] satisfies ResumeEntry[],

  // Skills as a chip's pin assignment: bus name → signals.
  skills: [
    {
      bus: "LLMs & Agents",
      pins: ["Claude API", "headless Claude Code", "Gemini Live API", "tool calling", "JSON-schema structured outputs", "RAG", "LLM-judge evals"],
    },
    {
      bus: "Search & Data",
      pins: ["Embeddings", "semantic search (pgvector, HNSW)", "BM25", "ranking", "SQL", "PostgreSQL", "SQLite", "Supabase (RLS)", "Redis"],
    },
    {
      bus: "Backend & Infra",
      pins: ["Python (FastAPI)", "TypeScript", "Node.js", "REST", "WebSockets", "SSE", "Docker", "Nginx", "Vercel", "Cloudflare R2", "AWS S3", "Git"],
    },
    {
      bus: "ML & Frontend",
      pins: ["PyTorch", "scikit-learn", "causal uplift", "ONNX Runtime", "React", "Next.js", "Redux Toolkit", "Tailwind CSS"],
    },
    { bus: "Also", pins: ["JavaScript", "Java", "C++"] },
  ],

  leadership: [
    "**Technical Lead, GDSC MIT Manipal** (2023–present): Gemini API and full-stack workshops for 200+ students; mentored 25+ developers.",
    "**Secretary-General, MAHE Model UN** (2025–26): led a 25-member board for 500+ delegates from 60+ institutions.",
    "**Certifications:** ML Specialization (Duke), Python for Data Science & AI (IBM), Prompt Engineering (AWS), Cloud Essentials (AWS).",
  ],
};
