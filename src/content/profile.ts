// About + contact content. Only verified facts: projects and roles come from the repos (see projects.ts).
// Optional links render only when set.

export type Profile = {
  name: string;
  role: string;
  intro: string[];
  practices: { title: string; body: string }[];
  facts: { label: string; value: string }[];
  github: string;
  email?: string;
  linkedin?: string;
  resume?: string; // path under /public or an external URL
};

export const profile: Profile = {
  name: "Ryan Gupta",
  role: "Engineer",
  intro: [
    "I build systems end to end, from the model to the interface people actually use.",
    "Over the last year that meant a causal-inference engine for payment recovery, an AI copilot for drug-safety teams built to FDA audit rules, recurrent language models that run in your browser, a voice assistant, a gaming social platform, and a satellite-terminal portal during my internship at Hughes.",
  ],
  practices: [
    {
      title: "ML that ships",
      body: "Benchmark the options under the same conditions, keep the winner, and put it behind a real product.",
    },
    {
      title: "Full-stack by default",
      body: "Next.js, FastAPI, Supabase, object storage and streaming: I take features from schema to UI.",
    },
    {
      title: "Built to be audited",
      body: "Policy gates, hash-chained logs and e-signatures where decisions need to be explained.",
    },
  ],
  facts: [
    { label: "Districts", value: "7" },
    { label: "Built", value: "2025 – 26" },
    { label: "Internship", value: "Hughes" },
  ],
  github: "https://github.com/RyanGupta16",
};
