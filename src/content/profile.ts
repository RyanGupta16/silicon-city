// About + contact content. Only verified facts: projects and roles come from the repos (see projects.ts).
// Optional links render only when set.

export type Profile = {
  name: string;
  role: string;
  pitch: string; // one line under the name in the hero
  intro: string[];
  practices: { title: string; body: string }[];
  facts: { label: string; value: string }[];
  github: string;
  email?: string;
  linkedin?: string;
  resume?: string; // internal route (the datasheet page) or an external URL
};

export const profile: Profile = {
  name: "Ryan Gupta",
  role: "Software Engineer",
  pitch:
    "I build AI agents and the products around them, end to end. Final year at MIT Manipal, available now: on-site in Gurugram, open to relocation and remote. Every project below is a district on this chip: scroll in.",
  intro: [
    "Hire one engineer, get the whole build: the AI, the backend, and the product people actually use.",
    "I'm a final-year engineering student at MIT Manipal, and I learn fastest by shipping. This year that meant a causal-uplift engine for failed payments, an AI copilot for drug-safety teams built to FDA audit rules, language models that run in your browser, an 11-agent system that runs my own job search, a social platform for gamers, and a satellite-operations portal at Hughes. I'm available now, on-site in Gurugram or anywhere you need me, including remote.",
  ],
  practices: [
    {
      title: "Productive from week one",
      body: "At Hughes I learned satellite operations from zero and shipped a production portal in five weeks. A new codebase doesn't slow me down for long.",
    },
    {
      title: "AI that's proven, not guessed",
      body: "I benchmarked five causal models on 100,000 rows before RecoverOps shipped one. When I say an AI feature works, I can show you the numbers.",
    },
    {
      title: "Every layer, one person",
      body: "React and Next.js, Python and FastAPI, Postgres, Claude and Gemini agents, Docker. I take a feature from idea to deployed without waiting on a handoff.",
    },
  ],
  facts: [
    { label: "Available", value: "Now" },
    { label: "Shipped", value: "7 projects" },
    { label: "Internship", value: "Hughes" },
  ],
  github: "https://github.com/RyanGupta16",
  email: "ryan.gupta2005@gmail.com",
  linkedin: "https://linkedin.com/in/ryangupta16",
  resume: "/resume/",
};
