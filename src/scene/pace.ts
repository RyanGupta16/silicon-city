// Keeping pace with the screen. The picture starts as sharp as is worth it, and while frames keep coming late it steps
// down: a little softer, then without the lens's focus, then softer still. It never steps back up, because that would
// show. If nothing helps, the limit is somewhere else (a battery saver, a 30 Hz screen) and it returns to full quality.
// Only the picture's own size changes, never the canvas, so a step can't flash.

const LEVELS = [
  { scale: 1, full: true },
  { scale: 0.83, full: true },
  { scale: 0.83, full: false },
  { scale: 0.67, full: false },
  { scale: 0.5, full: false },
];
const LATE = 21; // ms: more than a frame at 50 Hz
const LOOK = 900; // ms of frames for each verdict
const LAST = LEVELS.length - 1;

export const pace = { ...LEVELS[0] };
const run = { level: 0, first: 0, stuck: 0, done: false, wait: 2600, frames: 0, late: 0, sum: 0 };

const settle = (wait: number) => void Object.assign(run, { wait, frames: 0, late: 0, sum: 0 });
const go = (level: number) => {
  run.level = level;
  Object.assign(pace, LEVELS[level]);
};

// Graphics built into the processor get a head start: they'd only arrive there a few slow seconds later.
export function meet(gl: WebGL2RenderingContext) {
  let name = String(gl.getParameter(gl.RENDERER));
  if (/webkit/i.test(name)) name = String(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)); // Chrome and Safari only say more when asked
  go(/intel(?!.*\barc\b)/i.test(name) ? 2 : 0);
}

// Once a frame, with how long the last one took.
export function keepPace(ms: number) {
  if (run.done) return;
  if (ms > 250) {
    // once, something loaded or the tab was in the background; four times running, it's the machine
    if (++run.stuck > 3 && run.level < LAST) {
      run.first ||= ms;
      go(LAST);
    }
    return settle(700);
  }
  run.stuck = 0;
  if (run.wait > 0) return void (run.wait -= ms);
  run.frames++;
  run.sum += ms;
  if (ms > LATE) run.late++;
  if (run.sum < LOOK) return;
  const mean = run.sum / run.frames;
  const late = run.late / run.frames;
  settle(500);
  if (late < 0.3) return;
  run.first ||= mean;
  if (run.level < LAST) return go(Math.min(LAST, run.level + (mean > 30 ? 2 : 1)));
  run.done = true;
  if (mean > run.first * 0.88) go(0);
}
