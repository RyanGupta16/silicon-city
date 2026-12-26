// How each project works, as a signal path: the stages data passes through, in order. Every claim here restates
// one in projects.ts; add nothing that isn't there.

export type Stage = {
  name: string;
  detail: string;
  lanes?: string[]; // things that run side by side at this stage
  external?: boolean; // part of the system, but built by someone else
};

export const pipelines: Record<string, Stage[]> = {
  recoverops: [
    { name: "Failed payments arrive", detail: "A batch of failed charges. The question for each: does contacting this customer change anything?" },
    {
      name: "Estimate causal uplift",
      detail: "Five estimators trained on a 100k-row randomised experiment and benchmarked on a 20k holdout. The X-learner scored best (Qini 0.187).",
      lanes: ["T-learner", "S-learner", "X-learner", "DR-learner", "segment priors"],
    },
    { name: "Rank by expected net value", detail: "τ·amount − churn-uplift cost − contact cost. A paired model prices what a contact can break." },
    { name: "Policy gate", detail: "29 rules decide what may be sent at all; 18 of them cite the regulation they enforce." },
    { name: "Audit log", detail: "Every decision is hash-chained, so it can be cited and verified." },
    {
      name: "Act and observe",
      detail: "Decisions stream live to the console over SSE; without keys, Razorpay and Claude degrade to labelled mocks.",
      lanes: ["Razorpay test mode", "Claude Haiku diagnosis", "Next.js console"],
    },
  ],
  vigileai: [
    { name: "Case report", detail: "An adverse-event report enters a multi-tenant workspace." },
    { name: "CaseIntake", detail: "Claude extracts 20+ ICH E2B fields, each with a confidence score." },
    { name: "CodeAssist", detail: "Semantic search suggests MedDRA codes (pgvector, HNSW)." },
    { name: "ReportDraft", detail: "Claude writes the ICSR narrative as a draft, never as a submission." },
    { name: "Human e-signature", detail: "A person reviews and signs. Nothing is approved without it." },
    {
      name: "Database guarantees",
      detail: "Rules the application can't skip: they live in PostgreSQL.",
      lanes: ["audit triggers", "row-level security", "soft deletes only"],
    },
  ],
  echo: [
    { name: "TinyStories", detail: "30k stories, 6.2M training windows, an 8k-word vocabulary covering 99.87% of tokens." },
    {
      name: "Train under identical conditions",
      detail: "Same data and settings across 3 seeds, plus a parameter-matched (~4.0M) rerun, so architecture is the only variable.",
      lanes: ["RNN", "BiRNN", "LSTM", "GRU"],
    },
    {
      name: "Score the writing",
      detail: "Loss alone isn't enough, so the generated stories are scored too.",
      lanes: ["GPT-2 perplexity", "MiniLM similarity", "distinct-n, self-BLEU"],
    },
    { name: "Export to ONNX", detail: "Every trained model is converted to run without a server." },
    { name: "Run in your browser", detail: "Pick a model and a temperature, type a seed and watch it write." },
  ],
  "mark-xlvii": [
    { name: "Hunter", detail: "Scanned about 120 company job boards, plus LinkedIn and Internshala, on a 9 am schedule. Matching postings across boards merged 260 duplicates." },
    {
      name: "Verify before spending",
      detail: "Scam-language checks and web research on 453 companies blocked 96 fake listings before any scoring call.",
      lanes: ["Verifier", "Intel"],
    },
    { name: "Scorer", detail: "Claude scored each role from 0 to 100 through JSON-schema structured outputs, with hard eligibility rules. 260 of 1,438 reached the bar of 60." },
    {
      name: "Tailor the application",
      detail: "A deterministic fabrication check and an AI-judge critique loop guarded every résumé and cover letter.",
      lanes: ["Tailor", "Writer"],
    },
    { name: "Apply", detail: "Playwright filled in and submitted Greenhouse, Lever, Ashby and Internshala forms.", lanes: ["Form Filler"] },
    {
      name: "Follow through",
      detail: "An inbox agent turned interviews into calendar events, and a FastAPI panel updated within 2 seconds.",
      lanes: ["Mailer", "Calendar", "Outreach", "Strategist"],
    },
    { name: "Ask JARVIS", detail: "“How's the job hunt?” The voice assistant read back the day's report.", lanes: ["Silero VAD", "wake word", "JobPilot bridge"] },
  ],
  nexus: [
    { name: "Pick a clip", detail: "Upload starts in the browser." },
    { name: "Presigned URL", detail: "The server hands out a permission slip, not a pipe: single or multipart." },
    { name: "Straight to Cloudflare R2", detail: "Video bytes never pass through the app server." },
    { name: "HLS playback", detail: "Adaptive streaming with hls.js for clips, videos and live streams." },
    {
      name: "The social layer",
      detail: "33 pages over a 24-table Supabase schema with row-level security on every table.",
      lanes: ["communities", "squads", "ranked", "DMs"],
    },
  ],
  "hughes-oneweb": [
    { name: "OneWeb terminals", detail: "Satellite terminals report state and usage.", external: true },
    { name: "Spring Boot backend", detail: "Built by the Hughes team. I wrote the access spec it follows: JWT-scoped groups and IDOR checks.", external: true },
    { name: "Two channels in", detail: "Server-side paging for the device list; live events over STOMP.", lanes: ["REST", "STOMP / WebSocket"] },
    { name: "Enrich each alert", detail: "Sparse events are joined with cached terminal lookups, so every alert names its device and links to it." },
    { name: "Operator views", detail: "Scoped by role and group.", lanes: ["dashboard", "terminal history", "CSV reports"] },
  ],
  placementiq: [
    { name: "Résumé and job description", detail: "A student uploads both." },
    { name: "Supabase Edge Function", detail: "Keeps the model key on the server." },
    { name: "Gemini review", detail: "Returns keyword gaps and concrete fixes.", lanes: ["résumé analysis", "mock interview"] },
    { name: "Placement cell", detail: "Admins run drives and export applicants to Excel in one click." },
  ],
};
