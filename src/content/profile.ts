// About + contact content. Only verified facts: projects and roles come from the repos (see projects.ts).

type Profile = {
  name: string;
  role: string;
  pitch: string; // one line under the name in the hero
  now: [string, string][]; // where Ryan is, was, and can start
  intro: string;
  practices: { title: string; body: string }[];
  toolkit: [string, string][];
  github: string;
  email: string;
  linkedin: string;
};

export const profile: Profile = {
  name: "Ryan Gupta",
  role: "Software Engineer",
  pitch: "I build AI agents and the products around them, end to end.",
  now: [
    ["Now", "Final year at MIT Manipal"],
    ["Before", "Software engineering intern, Hughes"],
    ["Available", "Immediately, on site or remote"],
  ],
  intro:
    "I'm in the final year of a computer and communication engineering degree at MIT Manipal. I\u00a0take an idea the whole way: the model, the API, the database, the interface, and the measurements that show it works.",
  practices: [
    {
      title: "I pick things up quickly",
      body: "I joined Hughes with no background in satellites and delivered the frontend of their terminal portal in a one-month internship.",
    },
    {
      title: "I measure before I claim",
      body: "RecoverOps was benchmarked on a 100,000-row experiment. VigileAI was checked field by field, all 560 of them.",
    },
    {
      title: "I bring people along",
      body: "As technical lead of GDSC MIT Manipal I have run workshops for 200+ students and mentored 25+ developers. I\u00a0also led a board of 25 at MAHE Model UN.",
    },
  ],
  // from the résumé
  toolkit: [
    ["AI and agents", "Claude API, Gemini Live, tool calling, structured outputs, RAG, LLM-judge evals"],
    ["Machine learning", "PyTorch, scikit-learn, ONNX Runtime, causal uplift"],
    ["Backend", "FastAPI, Node.js, WebSockets, Docker, Nginx"],
    ["Data", "PostgreSQL, pgvector, SQLite, Supabase, Redis"],
    ["Frontend", "React, Next.js, Redux Toolkit, Tailwind CSS, three.js"],
  ],
  github: "https://github.com/RyanGupta16",
  email: "ryan.gupta2005@gmail.com",
  linkedin: "https://linkedin.com/in/ryangupta16",
};
