// The measurements behind the figures, on the displays in the city and in the case studies. Each comes from the project's
// own benchmark, test or records. Nothing here is estimated or rounded up.

// RecoverOps: Qini score of each estimator on a 20,000-row holdout.
export const QINI: [string, number][] = [
  ["X-learner", 0.187],
  ["S-learner", 0.185],
  ["T-learner", 0.184],
  ["DR-learner", 0.184],
  ["Segment priors", 0.151],
];

// VigileAI: 28 fields in each of 20 synthetic reports, the lowest of three runs.
export const FIELDS = { right: 556, all: 560 };

// ECHO: perplexity on unseen stories after each epoch, seed 42.
export const CURVES: [string, number[]][] = [
  ["RNN", [35.46, 31.82, 29.34, 27.58, 25.72, 24.38, 23.73, 23.56]],
  ["BiRNN", [39.9, 36.1, 33.52, 30.07, 27.24, 25.09, 23.94, 23.67]],
  ["LSTM", [29.85, 22.8, 20.12, 18.69, 17.78, 17.2, 16.97, 16.92]],
  ["GRU", [25.5, 21.86, 19.79, 18.27, 17.13, 16.27, 15.89, 15.8]],
];
// What the GRU wrote from this opening, at temperature 0.5.
export const STORY = {
  prompt: "Once upon a time, there was a little girl named Lily. She",
  text: "loved to play with her toys and read the book. One day, her mom said, “It’s time to go home, Lily.",
};

// JobPilot: how many roles got each score, in steps of five from 0, and the score a role had to reach.
export const SCORES = [18, 115, 147, 125, 67, 98, 108, 104, 131, 81, 83, 101, 75, 44, 60, 33, 33, 15, 0, 0];
export const PASS = 60;
export const FUNNEL = { found: 1804, scored: 1438, passed: 260 };
