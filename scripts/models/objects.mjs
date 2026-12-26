// The eight objects, one to a district. Space: x to the viewer's right, y up, z toward the viewer; each stands on the
// same plinth and stays inside radius 1.85 and height 3.4.
import { annulus, ball, bead, BOB, box, dial, GLOW, hoop, lathe, loop, mix, picture, plate, polished, polygon, prism, PULSE, range, ROCK, rod, rounded, rrect, sector, skin, SPIN, SWAY, TAU, toward, winding, wire } from "./stock.mjs";
import { isLand } from "./world.mjs";

const FLOOR = 0.29; // the top of the plinth
function plinth(b) {
  b.part();
  b.add("stone", lathe([[0, 0], [1.9, 0], [1.9, 0.1], [1.86, 0.13], [1.72, 0.13], [1.72, 0.25], [1.68, FLOOR], [1.3, FLOOR], [0.9, FLOOR], [0.5, FLOOR], [0, FLOOR]], 96));
  b.add("brass", hoop(1.7, 1.737, 0.035, 0.006, 128), { at: [0, 0.13, 0] });
}

// ---------- RecoverOps ----------
// A precision balance: a failed payment on one side, the message that might bring it back on the other. The set of
// weights in front has twenty-nine pieces, one for each rule a message has to pass.
function recoverops(b) {
  plinth(b);
  const P = [0, 2.98, -0.3]; // the edge the beam rocks on
  const L = 1.2; // half the beam
  const ROCKING = 0.024;
  b.part({ order: 0.02 });
  b.within({ at: [0, FLOOR, -0.06] }, () => {
    for (const x of [-1.02, 1.02]) for (const z of [-0.4, 0.4]) b.add("brass", lathe([[0, 0], [0.1, 0], [0.1, 0.03], [0.085, 0.045], [0.04, 0.05], [0.04, 0.09], [0, 0.09]], 24), { at: [x, 0, z] });
    b.add("enamel", plate(rrect(2.4, 1.12, 0.14), 0.17, 0.035, { steps: 3, curve: 8 }), { at: [0, 0.07, 0] });
    const line = rrect(2.24, 0.96, 0.08);
    line.holes.push(rrect(2.21, 0.93, 0.066));
    b.add("brass", plate(line, 0.008, 0.002, { curve: 6 }), { at: [0, 0.236, 0], small: true });
  });
  const TOP = FLOOR + 0.24;
  // the column
  b.part({ order: 0.12, ex: [0, 0.35, 0] });
  b.add("brass", lathe([[0, 0], [0.27, 0], [0.27, 0.035], [0.245, 0.055], [0.17, 0.07], [0.125, 0.13], [0.09, 0.25], [0.072, 0.42], [0.06, 1.2], [0.056, 2.08], [0.066, 2.11], [0.1, 2.13], [0.1, 2.17], [0.066, 2.19], [0.056, 2.24], [0.056, 2.3], [0, 2.3]], 48), { at: [0, TOP, P[2]] });
  for (const z of [-0.105, 0.075]) b.add("brass", prism(rounded([[-0.11, -0.2], [0.11, -0.2], [0.06, 0.1], [-0.06, 0.1]], 0.04), 0.03, 0.007, { curve: 5 }), { at: [0, P[1], P[2] + z] });
  b.add("steel", rod(0.036, 0.26, 0.008, 24), { at: [0, P[1], P[2] - 0.13], rot: [Math.PI / 2, 0, 0] });
  // the scale its needle swings over
  b.part({ order: 0.3, ex: [0, 0.2, 0.4] });
  b.within({ at: [P[0], P[1], P[2] + 0.1] }, () => {
    b.add("ceramic", prism(sector(1.36, 1.56, -Math.PI / 2 - 0.19, -Math.PI / 2 + 0.19), 0.025, 0.006, { curve: 12 }));
    range(21).forEach((k) => {
      const t = -Math.PI / 2 + ((k - 10) / 10) * 0.155;
      const long = k % 5 === 0 ? 0.07 : 0.04;
      b.add("ink", box(0.0065, long, 0.004, 0.001), { at: [Math.cos(t) * (1.54 - long / 2), Math.sin(t) * (1.54 - long / 2), 0.026], rot: [0, 0, t + Math.PI / 2], small: true });
    });
    b.add("brass", box(0.09, 0.05, 0.1, 0.01), { at: [0, -1.44, -0.045] });
  });
  // the beam
  b.part({ order: 0.36, ex: [0, 0.75, 0], move: [ROCK, 0.07, 0, ROCKING], dir: [0, 0, 1], pivot: P });
  const over = (x) => mix(0.115, 0.036, (x - 0.15) / (L - 0.15));
  const under = (x) => mix(-0.085, -0.03, (x - 0.15) / (L - 0.15));
  const beam = polygon([[-L, -0.03], [-0.15, -0.085], [0, -0.105], [0.15, -0.085], [L, -0.03], [L + 0.03, 0.003], [L, 0.036], [0.15, 0.115], [0, 0.15], [-0.15, 0.115], [-L, 0.036], [-L - 0.03, 0.003]]);
  for (const s of [-1, 1])
    range(5).forEach((k) => {
      const [x0, x1] = [0.19 + k * 0.18, 0.19 + k * 0.18 + 0.15];
      const lean = 0.028;
      const hole = [[x0, under(x0) + 0.021], [x1 - lean, under(x1) + 0.021], [x1, over(x1) - 0.021], [x0 + lean, over(x0) - 0.021]].map(([x, y]) => [x * s, y]);
      beam.holes.push(rounded(s > 0 ? hole.reverse() : hole, 0.016));
    });
  b.add("brass", prism(beam, 0.075, 0.009, { curve: 4 }), { at: [0, P[1], P[2] - 0.0375] });
  b.add("steel", prism(polygon([[-0.02, 0], [0.02, 0], [0.004, -1.46], [-0.004, -1.46]]), 0.012, 0.003), { at: [0, P[1], P[2] + 0.13] });
  b.add("steel", dial([[0, 0], [0.05, 0], [0.05, 0.02], [0.03, 0.035], [0, 0.035]], 24), { at: [0, P[1], P[2] + 0.13] });
  b.strut("brass", [0, P[1] + 0.13, P[2]], [0, P[1] + 0.27, P[2]], 0.018, 14);
  b.add("brass", ball(0.045, 18), { at: [0, P[1] + 0.29, P[2]] });
  for (const s of [-1, 1]) b.add("steel", rod(0.024, 0.15, 0.006, 16), { at: [s * L, P[1], P[2] - 0.075], rot: [Math.PI / 2, 0, 0] });
  // the pans
  const PAN = TOP + 0.36;
  for (const s of [-1, 1]) {
    b.part({ order: 0.48, ex: [s * 0.55, 0.2, 0], move: [BOB, 0.07, 0, L * ROCKING], dir: [0, s, 0] });
    b.within({ at: [s * L, 0, P[2]] }, () => {
      b.add("steel", loop(0.05, 0.011, 28, 7), { at: [0, P[1] - 0.045, 0], rot: [0, Math.PI / 2, 0] });
      b.strut("steel", [0, P[1] - 0.09, 0], [0, P[1] - 0.32, 0], 0.011, 10);
      b.add("brass", ball(0.036, 16), { at: [0, P[1] - 0.33, 0] });
      range(3).forEach((k) => {
        const t = -Math.PI / 2 + ((k + 0) / 3) * TAU;
        const rim = [Math.cos(t) * 0.475, PAN + 0.05, Math.sin(t) * 0.475];
        b.strut("steel", [0, P[1] - 0.34, 0], rim, 0.0075, 8);
        b.add("brass", bead(0.02), { at: rim, small: true });
      });
      b.add("brass", lathe([[0, -0.03], [0.05, -0.03], [0.06, -0.005], [0.38, 0], [0.45, 0.018], [0.5, 0.058], [0.508, 0.07], [0.5, 0.077], [0.488, 0.07], [0.44, 0.036], [0.37, 0.018], [0, 0.018]], 64), { at: [0, PAN, 0] });
    });
  }
  // left, the payment: a card in a stand
  const lift = (s) => ({ move: [BOB, 0.07, 0, L * ROCKING], dir: [0, s, 0] });
  b.part({ order: 0.62, ex: [-0.2, 0.75, 0.2], ...lift(-1) });
  b.within({ at: [-L, PAN + 0.018, P[2] + 0.04], rot: [0, 0.2, 0] }, () => {
    b.add("gunmetal", box(0.4, 0.055, 0.17, 0.012), { at: [0, 0.028, 0] });
    b.within({ at: [0, 0.045, 0.03], rot: [-0.3, 0, 0] }, () => {
      b.add("enamel", prism(rrect(0.86, 0.542, 0.045), 0.02, 0.005, { curve: 6 }), { at: [0, 0.271, 0] });
      b.add("brass", prism(rrect(0.115, 0.088, 0.016), 0.005, 0.002, { curve: 4 }), { at: [-0.28, 0.33, 0.019], small: true });
      for (const y of [-0.022, 0, 0.022]) b.add("ink", box(0.112, 0.0028, 0.002, 0), { at: [-0.28, 0.33 + y, 0.0245], small: true });
      range(16).forEach((k) => b.add("ceramic", box(0.026, 0.034, 0.005, 0.002), { at: [-0.34 + k * 0.037 + Math.floor(k / 4) * 0.03, 0.2, 0.021], small: true }));
      b.add("ceramic", box(0.24, 0.02, 0.004, 0.002), { at: [-0.232, 0.1, 0.021], small: true });
      b.add("brass", loop(0.05, 0.007, 32, 6), { at: [0.32, 0.105, 0.021], small: true });
    });
  });
  // right, the message
  b.part({ order: 0.66, ex: [0.2, 0.75, 0.2], ...lift(1) });
  b.within({ at: [L, PAN + 0.018, P[2] + 0.04], rot: [0, -0.2, 0] }, () => {
    b.add("gunmetal", box(0.36, 0.055, 0.17, 0.012), { at: [0, 0.028, 0] });
    b.within({ at: [0, 0.045, 0.03], rot: [-0.3, 0, 0] }, () => {
      b.add("ceramic", prism(rrect(0.78, 0.52, 0.02), 0.022, 0.006, { curve: 3 }), { at: [0, 0.26, 0] });
      b.add("paper", prism(rounded([[-0.385, 0.255], [0, -0.035], [0.385, 0.255]], 0.03), 0.008, 0.003, { curve: 4 }), { at: [0, 0.26, 0.02], small: true });
      b.add("enamel", dial([[0, 0], [0.058, 0], [0.062, 0.006], [0.055, 0.014], [0.036, 0.012], [0, 0.012]], 28), { at: [0, 0.262, 0.026], small: true });
    });
  });
  // the weights
  b.part({ order: 0.24, ex: [0, 0, 0.7] });
  b.add("gunmetal", box(2.02, 0.055, 0.3, 0.014), { at: [0, TOP + 0.028, 0.3] });
  range(29).forEach((i) => {
    const row = i < 14 ? 0 : 1;
    const x = row ? (i - 14 - 7) * 0.131 : (i - 6.5) * 0.138;
    const r = row ? mix(0.044, 0.028, (i - 14) / 14) : mix(0.056, 0.044, i / 13);
    const h = r * 1.5;
    b.part({ order: 0.5 + (i / 28) * 0.45, ex: [0, 0.5, 0.35] });
    b.add("brass", lathe([[0, 0], [r, 0], [r, h], [r * 0.88, h + 0.007], [r * 0.36, h + 0.01], [r * 0.3, h + r * 0.4], [r * 0.52, h + r * 0.6], [r * 0.5, h + r * 0.92], [0, h + r]], 14), { at: [x, TOP + 0.055, row ? 0.375 : 0.225] });
  });
}

// ---------- VigileAI ----------
// A medicine under examination: a scanner travels along the capsule, as the system reads a report field by field. The
// report itself lies in front with a pen on it, because a person signs every case.
function vigileai(b) {
  plinth(b);
  const [R, H, Y] = [0.56, 0.6, 1.5]; // radius, half the straight part, and how high it's held
  const fillet = (r, x, k, from, n = 4) => range(n + 1).map((i) => { const t = from + (i / n) * (Math.PI / 2); return [r + Math.cos(t) * k, x + Math.sin(t) * k]; });
  const dome = (r, n = 14) => range(n + 1).map((k) => [Math.cos((k / n) * (Math.PI / 2)) * r, Math.sin((k / n) * (Math.PI / 2)) * r]);
  const across = [0, 0, -Math.PI / 2]; // turned parts lie along x
  b.within({ at: [0, FLOOR, -0.34], rot: [0, 0.3, 0] }, () => {
    // the bench, with a pair of rails and a lead screw between them
    b.part({ order: 0.02 });
    b.add("gunmetal", plate(rrect(2.92, 0.86, 0.14), 0.15, 0.035, { steps: 3, curve: 8 }));
    for (const s of [-1, 1]) {
      b.add("ceramic", box(0.15, 0.26, 0.7, 0.03), { at: [s * 1.33, 0.27, 0] });
      b.add("steel", rod(0.034, 2.56, 0.006, 20), { at: [-1.28, 0.3, s * 0.24], rot: across });
      for (const z of [-0.24, 0.24]) b.add("brass", hoop(0.034, 0.056, 0.02, 0.004, 24), { at: [s * 1.33 - (s > 0 ? 0.09 : -0.07), 0.3, z], rot: across, small: true });
    }
    b.add("brass", lathe([[0, 0], ...range(86).flatMap((k) => [[0.024, k * 0.0297], [0.031, k * 0.0297 + 0.013]]), [0, 2.56]], 12), { at: [-1.28, 0.3, 0], rot: across, smooth: 10 });
    // the two rests that hold the capsule by its ends
    b.part({ order: 0.14, ex: [0, 0.25, 0] });
    for (const s of [-1, 1]) {
      const r = Math.sqrt(R * R - 0.36 * 0.36);
      b.within({ at: [s * (H + 0.36) - 0.04, Y, 0], rot: [0, Math.PI / 2, 0] }, () => {
        b.add("rubber", prism(sector(r + 0.004, r + 0.03, Math.PI * 1.14, Math.PI * 1.86), 0.08, 0.008, { curve: 18 }));
        b.add("steel", prism(sector(r + 0.028, r + 0.075, Math.PI * 1.12, Math.PI * 1.88), 0.08, 0.012, { curve: 18 }));
      });
      b.add("steel", lathe([[0, 0], [0.12, 0], [0.12, 0.02], [0.05, 0.05], [0.036, 0.1], [0.036, 0.88], [0, 0.88]], 28), { at: [s * (H + 0.36), 0.15, 0] });
    }
    // the capsule
    const roll = { move: [SPIN, 0.02, 0, 0], dir: [1, 0, 0], pivot: [0, Y, 0], alone: true };
    b.part({ order: 0.5, ex: [0.9, 0.35, 0], ...roll });
    b.add("enamel", lathe([[R - 0.02, -0.075], [R + 0.004, -0.07], [R + 0.01, -0.06], [R + 0.01, 0.3], [R + 0.01, H], ...dome(R + 0.01).slice(1).map(([r, h]) => [r, H + h])], 72), { at: [0, Y, 0], rot: across });
    b.add("ceramic", lathe([[0, 0], [R - 0.03, 0], [R - 0.03, 0.02], [0, 0.02]], 48), { at: [0, Y, 0], rot: across });
    b.part({ order: 0.42, ex: [-0.75, 0.35, 0], ...roll });
    b.add("glass", lathe([...dome(R).reverse().map(([r, h]) => [r, -H - h]), [R, -0.3], [R, 0]], 64), { at: [0, Y, 0], rot: across });
    b.part({ order: 0.36, ex: [-0.2, 0.35, 0], ...roll });
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dose = [];
    for (let tries = 0; tries < 26000 && dose.length < 210; tries++) {
      const p = [-0.06 - rnd() * (H + R - 0.12), (rnd() - 0.5) * 2 * R, (rnd() - 0.5) * 2 * R];
      if (Math.hypot(p[1], p[2], Math.min(0, p[0] + H)) < R - 0.075 && dose.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.122)) dose.push(p);
    }
    dose.forEach(([x, y, z], i) => b.add(i % 9 === 0 ? "brass" : i % 3 === 0 ? "enamel" : "ceramic", bead(0.06), { at: [x, Y + y, z], smooth: 80 }));
    // the scanner
    const scan = { move: [SWAY, 0.055, 0, 0.84], dir: [1, 0, 0] };
    b.part({ order: 0.66, ex: [0, 0.9, 0], ...scan });
    b.within({ at: [-0.42, 0, 0] }, () => {
      const [r0, r1, w] = [0.71, 0.99, 0.13];
      b.add("ceramic", lathe([[r0, -w + 0.02], [r0 + 0.02, -w], [r1 - 0.06, -w], ...fillet(r1 - 0.06, -w + 0.06, 0.06, -Math.PI / 2), [r1, 0], ...fillet(r1 - 0.06, w - 0.06, 0.06, 0), [r0 + 0.02, w], [r0, w - 0.02], [r0, -w + 0.02]], 88), { at: [0, Y, 0], rot: across });
      b.add("light", hoop(r0 - 0.012, r0 + 0.002, 0.036, 0.004, 88), { at: [-0.018, Y, 0], rot: across });
      for (const s of [-1, 1]) {
        b.add("black", hoop(r0 - 0.008, r0 + 0.004, 0.07, 0.004, 88), { at: [s * 0.065 - 0.035, Y, 0], rot: across });
        b.add("steel", hoop(0.8, 0.816, 0.012, 0.003, 88), { at: [s * (w + 0.002) - 0.006, Y, 0], rot: across, small: true });
      }
      b.add("enamel", hoop(r1 - 0.004, r1 + 0.004, 0.05, 0.002, 88), { at: [-0.025, Y, 0], rot: across });
      range(8).forEach((k) => {
        const t = ((k + 0.5) / 8) * TAU;
        for (const s of [-1, 1]) b.add("gunmetal", dial([[0, 0], [0.022, 0], [0.022, 0.01], [0.012, 0.012], [0, 0.008]], 12), { at: [s * w, Y + Math.sin(t) * 0.9, Math.cos(t) * 0.9], rot: [0, s * Math.PI / 2, 0], small: true });
      });
      // its carriage
      b.add("ceramic", prism(rounded([[-0.3, 0], [0.3, 0], [0.24, 0.24], [-0.24, 0.24]], 0.05), 0.2, 0.025, { curve: 6, steps: 2 }), { at: [-0.1, 0.36, 0], rot: [0, Math.PI / 2, 0] });
      b.add("gunmetal", box(0.36, 0.17, 0.66, 0.03), { at: [0, 0.3, 0] });
    });
  });
  // the report
  b.part({ order: 0.8, ex: [-0.2, 0.3, 0.7] });
  b.within({ at: [-0.42, FLOOR, 1.12], rot: [0, 0.12, 0] }, () => {
    b.add("gunmetal", prism(rounded([[-0.36, 0], [0.36, 0], [0.36, 0.34], [-0.36, 0.05]], 0.02), 1.2, 0.012, { curve: 3 }), { at: [-0.6, 0, 0], rot: [0, Math.PI / 2, 0] });
    b.within({ at: [0, 0.206, 0], rot: [0.384 - Math.PI / 2, 0, 0] }, () => {
      b.add("paper", prism(rrect(1.06, 0.68, 0.012), 0.016, 0.003, { curve: 3 }), { at: [0.004, 0.004, 0] });
      b.add("print", picture(1.04, 0.66), { at: [0, 0, 0.0175], small: true });
      b.add("brass", box(0.16, 0.05, 0.03, 0.008), { at: [-0.42, 0.33, 0.016] });
    });
  });
  b.part({ order: 0.94, ex: [0.3, 0.8, 0.5] });
  b.within({ at: [0.02, FLOOR + 0.245, 1.13], rot: [0.384, 0.12, 0] }, () =>
    b.within({ rot: [0, -0.62, 0] }, () => {
      b.add("black", lathe([[0, 0], [0.024, 0.004], [0.031, 0.05], [0.034, 0.3], [0.032, 0.42], [0, 0.42]], 20), { at: [0.2, 0, 0.0], rot: across });
      b.add("brass", hoop(0.02, 0.0345, 0.02, 0.003, 20), { at: [0.2, 0, 0], rot: across });
      b.add("black", lathe([[0, 0], [0.012, 0], [0.026, 0.12], [0.029, 0.24], [0, 0.24]], 20), { at: [-0.04, 0, 0], rot: across });
      b.add("brass", lathe([[0, -0.1], [0.004, -0.1], [0.014, -0.03], [0.012, 0], [0, 0]], 10), { at: [-0.04, 0, 0], rot: across });
      b.add("brass", box(0.2, 0.008, 0.014, 0.003), { at: [0.47, 0.037, 0] });
    }),
  );
}

// ---------- ECHO ----------
// A story book, open, and the network that reads it: words lift off the page, pass through two layers, and one word
// comes out at the top: the next.
function echo(b) {
  plinth(b);
  const TILT = 0.42;
  const SPREAD = 220 / 255; // how much of the print is the two pages; the word on the tag is above them
  b.part({ order: 0.02 });
  b.add("gunmetal", lathe([[0, 0], [0.62, 0], [0.62, 0.04], [0.57, 0.075], [0.16, 0.11], [0.085, 0.19], [0.075, 0.6], [0, 0.6]], 56), { at: [0, FLOOR, 0.16] });
  b.add("brass", hoop(0.38, 0.4, 0.01, 0.003, 72), { at: [0, FLOOR + 0.088, 0.16], small: true });
  b.within({ at: [0, FLOOR + 0.78, 0.22], rot: [TILT, 0, 0] }, () => {
    b.part({ order: 0.1, ex: [0, 0.15, 0] });
    b.add("gunmetal", plate(rrect(1.7, 1.2, 0.08), 0.045, 0.012), { at: [0, -0.125, 0] });
    b.add("brass", box(1.3, 0.1, 0.035, 0.01), { at: [0, -0.05, 1.03] });
    for (const s of [-1, 1]) b.add("gunmetal", box(0.05, 0.03, 0.5, 0.008), { at: [s * 0.45, -0.1, 0.8] });
    const [W, D] = [1.32, 0.95]; // a page, and half its height
    b.part({ order: 0.2, ex: [0, 0.35, 0] });
    for (const s of [-1, 1]) {
      b.add("cloth", box(1.4, 0.045, 2.02, 0.014), { at: [s * 0.735, -0.052, 0] });
      for (const z of [-1, 1]) b.add("brass", plate(rounded([[0, 0], [s * 0.2, 0], [s * 0.2, z * 0.2]].sort(() => 0), 0.012), 0.052, 0.006, { curve: 3 }), { at: [s * 1.24, -0.078, -z * 0.815] });
    }
    b.add("cloth", box(0.11, 0.04, 2.02, 0.014), { at: [0, -0.066, 0] });
    // the pages, rising from the fold
    const rise = (x) => 0.21 * (1 - Math.exp(-x * 9)) * (1 - 0.24 * (x / W) ** 2);
    const xs = range(18).map((k) => W * (k / 17) ** 1.5);
    const along = xs.map((x, i) => xs.slice(1, i + 1).reduce((sum, q, j) => sum + Math.hypot(q - xs[j], rise(q) - rise(xs[j])), 0));
    for (const s of [-1, 1]) {
      const order = s > 0 ? xs.map((_, i) => i) : xs.map((_, i) => 17 - i);
      const u = (i) => 0.502 + s * 0.498 * (along[i] / along[17]);
      b.part({ order: 0.3 + (s > 0 ? 0.06 : 0), ex: [s * 0.25, 0.5, 0] });
      b.add("print", skin([-D, 0, D].map((z) => order.map((i) => [s * xs[i], rise(xs[i]) - 0.028, z])), { uv: (r, c) => [u(order[c]), (1 - r / 2) * SPREAD] }));
      range(8).forEach((k) => {
        const [f0, f1] = [k / 8, (k + 1) / 8];
        const y = (i, f) => mix(-0.03, rise(xs[i]) - 0.028, f);
        const surface = k % 2 ? "edge" : "paper";
        b.add(surface, skin([[[s * W, y(17, f1), -D], [s * W, y(17, f1), D]], [[s * W, y(17, f0), -D], [s * W, y(17, f0), D]]], { flip: s < 0 }));
        for (const z of [-1, 1]) b.add(surface, skin([order.map((i) => [s * xs[i], y(i, f1), z * D]), order.map((i) => [s * xs[i], y(i, f0), z * D])], { flip: z < 0 }));
      });
    }
    b.part({ order: 0.56, ex: [0, 0.6, 0.4] });
    b.add("enamel", skin([-0.024, 0.024].map((x) => [[x, 0.02, -0.98], [x, 0.012, 0], [x, 0.016, 0.93], [x + 0.004, -0.02, 1.0], [x + 0.012, -0.16, 1.045], [x + 0.03, -0.34, 1.05]])), { smooth: 70 });
    b.add("enamel", skin([-0.024, 0.024].map((x) => [[x, 0.017, -0.98], [x, 0.009, 0], [x, 0.013, 0.93], [x + 0.004, -0.023, 0.997], [x + 0.012, -0.16, 1.041], [x + 0.03, -0.34, 1.046]]), { flip: true }), { smooth: 70 });
  });
  // the network
  const tiers = [
    { n: 7, y: 1.66, w: 2.3, z: -0.68, r: 0.066, of: "ceramic" },
    { n: 6, y: 2.13, w: 1.9, z: -0.62, r: 0.096, of: "enamel" },
    { n: 4, y: 2.57, w: 1.2, z: -0.56, r: 0.11, of: "enamel" },
    { n: 1, y: 2.93, w: 0, z: -0.52, r: 0.07, of: "brass" },
  ];
  const node = ({ n, y, w, z }, i) => { const t = n > 1 ? i / (n - 1) - 0.5 : 0; return [t * w, y - t * t * 0.24, z + t * t * 0.1]; };
  tiers.forEach((tier, k) => {
    const order = 0.58 + k * 0.11;
    b.part({ order, ex: [0, 0.35 + k * 0.32, 0] });
    range(tier.n).forEach((i) => {
      const p = node(tier, i);
      if (k) range(tiers[k - 1].n).forEach((j) => b.strut("steel", node(tiers[k - 1], j), p, 0.0062, 6));
      else b.strut("steel", [p[0], 1.38, -0.63], p, 0.0062, 6); // up from the head of the page
    });
    range(tier.n).forEach((i) => {
      b.part({ order: order + 0.03, ex: [0, 0.35 + k * 0.32, 0], move: [GLOW, 0.22, -k * 0.13 - (k ? 0 : i * 0.03), 0] });
      const p = node(tier, i);
      b.add(tier.of, ball(tier.r, k === 3 ? 32 : 20), { at: p });
      if (k === 1 || k === 2) b.add("brass", hoop(tier.r - 0.004, tier.r + 0.007, 0.022, 0.004, 28), { at: [p[0], p[1] - 0.011, p[2]] });
    });
  });
  // the word it chose
  b.part({ order: 0.97, ex: [0, 1.5, 0] });
  b.within({ at: [0, 3.18, -0.52], rot: [-0.12, 0, 0] }, () => {
    b.add("brass", prism(rrect(0.98, 0.38, 0.07), 0.05, 0.012, { curve: 6, steps: 2 }), { at: [0, 0, -0.03] });
    b.add("print", picture(0.9, 0.3, [0, 222 / 255, 90 / 255, 1]), { at: [0, 0, 0.0215], small: true });
  });
}

// ---------- MARK XLVII × JobPilot ----------
// An arc reactor on a test stand. Eleven copper coils round one ring: one for each of the eleven agents.
function mark(b) {
  plinth(b);
  const C = [0, 2.03, -0.05];
  const HOLD = 1.565; // where the yoke takes hold of it
  // the stand
  b.part({ order: 0.02 });
  b.add("gunmetal", lathe([[0, 0], [0.92, 0], [0.92, 0.05], [0.86, 0.1], [0.36, 0.13], [0.24, 0.2], [0, 0.2]], 72), { at: [0, FLOOR, C[2]] });
  b.add("brass", hoop(0.6, 0.63, 0.012, 0.004, 96), { at: [0, FLOOR + 0.108, C[2]] });
  b.part({ order: 0.08, ex: [0, 0.12, 0] });
  const yoke = sector(HOLD - 0.045, HOLD + 0.05, Math.PI, TAU);
  b.within({ at: [C[0], C[1], C[2] - 0.1] }, () => {
    b.add("enamel", prism(yoke, 0.2, 0.022, { curve: 40 }));
    for (const s of [-1, 1]) {
      b.add("enamel", box(0.095, 0.2, 0.2, 0.022), { at: [s * (HOLD + 0.0025), 0.09, 0.1] });
      b.add("steel", rod(0.075, 0.34, 0.01, 28), { at: [s * 1.3, 0, 0.1], rot: [0, 0, -s * Math.PI / 2] });
    }
  });
  for (const s of [-1, 1]) {
    b.part({ order: 0.86, ex: [s * 0.5, 0, 0] });
    b.within({ at: [s * (HOLD + 0.05), C[1], C[2]], rot: [0, 0, -s * Math.PI / 2] }, () => {
      b.add("brass", lathe([[0, 0], [0.13, 0], [0.13, 0.03], [0.115, 0.045], [0.115, 0.1], [0.1, 0.115], [0.05, 0.115], [0.045, 0.1], [0, 0.1]], 36));
      range(18).forEach((k) => b.add("brass", box(0.016, 0.06, 0.016, 0.004), { at: [Math.cos((k / 18) * TAU) * 0.116, 0.072, Math.sin((k / 18) * TAU) * 0.116], rot: [0, -(k / 18) * TAU, 0], small: true }));
    });
  }

  b.within({ at: C, rot: [-0.3, 0, 0] }, () => {
    const nod = { move: [ROCK, 0.05, 0, 0.05], dir: [1, 0, 0] };
    // the housing, finned to shed heat
    b.part({ order: 0.14, ex: [0, 0, -0.55], ...nod });
    const fins = range(6).flatMap((k) => { const z = -0.41 + k * 0.05; return [[1.2, z], [1.3, z + 0.004], [1.3, z + 0.022], [1.2, z + 0.026]]; });
    b.add("gunmetal", dial([[0, -0.6], [0.6, -0.6], [0.62, -0.58], [0.62, -0.53], [1.0, -0.5], [1.16, -0.44], [1.2, -0.42], ...fins, [1.2, -0.1], [1.33, -0.1], [1.35, -0.08], [1.35, -0.03], [1.19, -0.03], [1.19, -0.24], [0, -0.24]], 88));
    // the bezel: eleven steel segments with a hairline between them
    range(11).forEach((i) => {
      const a = Math.PI / 2 + ((i + 0.5) / 11) * TAU;
      const half = Math.PI / 11 - 0.008;
      b.part({ order: 0.42 + (i / 11) * 0.2, ex: [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.55], ...nod });
      b.within({ rot: [0, 0, a] }, () => {
        b.add("steel", prism(sector(1.205, 1.4, -half, half), 0.1, 0.014, { curve: 14 }), { at: [0, 0, -0.035] });
        b.add("black", prism(sector(1.285, 1.32, -0.11, 0.11), 0.008, 0.002, { curve: 8 }), { at: [0, 0, 0.062], small: true });
        for (const s of [-1, 1]) b.screw([Math.cos(s * 0.19) * 1.302, Math.sin(s * 0.19) * 1.302, 0.064], 0.032, "gunmetal");
      });
    });
    // the light behind the coils
    b.part({ order: 0.2, ex: [0, 0, 0.1], ...nod });
    b.add("lamp", dial([[0.8, -0.236], [0.8, -0.2], [1.17, -0.2], [1.17, -0.236]].reverse(), 88));
    // the coils
    const gauge = 0.033;
    range(11).forEach((i) => {
      const a = Math.PI / 2 + (i / 11) * TAU;
      const out = [Math.cos(a), Math.sin(a)];
      const order = 0.28 + (i / 11) * 0.36;
      b.part({ order, ex: [out[0] * 0.4, out[1] * 0.4, 0.5], ...nod });
      b.within({ rot: [0, 0, a] }, () => {
        b.add("copper", winding(0.35, 0.27, 0.07, 8, gauge), { at: [0.985, 0, -0.06], smooth: 50 });
        for (const s of [-1, 1]) b.add("black", prism(rrect(0.4, 0.32, 0.06), 0.02, 0.006, { curve: 4 }), { at: [0.985, s * 0.143 + 0.01, -0.06], rot: [Math.PI / 2, 0, 0] });
        // the steel clip that holds it down
        const clip = [[-0.235, -0.06], [-0.215, -0.06], [-0.215, 0.155], [0.215, 0.155], [0.215, -0.06], [0.235, -0.06], [0.235, 0.175], [-0.235, 0.175]];
        b.add("steel", prism(rounded(clip, 0.016), 0.075, 0.006, { curve: 3 }), { at: [0.985, 0.0375, -0.06], rot: [Math.PI / 2, 0, 0] });
        b.screw([0.985, 0, 0.112], 0.026, "brass");
        // its lead, down to a terminal on the inner ring
        b.add("copper", wire([[0.81, 0.12, 0.03], [0.77, 0.15, 0.09], [0.725, 0.12, 0.09], [0.715, 0.1, 0.03]], 0.011, { seg: 10, sides: 5 }));
      });
      // and the window beside it, which lights as its agent takes a turn
      b.part({ order: order + 0.05, ex: [0, 0, 0.8], move: [GLOW, 0.09, -i / 11, 0.05], dir: [1, 0, 0] });
      b.within({ rot: [0, 0, a + Math.PI / 11] }, () => b.add("light", prism(sector(0.85, 1.14, -0.088, 0.088), 0.21, 0.022, { curve: 4 }), { at: [0, 0, -0.19] }));
    });
    // the inner ring, with an opening for each
    b.part({ order: 0.62, ex: [0, 0, 0.85], ...nod });
    const slotted = annulus(0.505, 0.775);
    range(11).forEach((i) => {
      const a = ((i + 0.5) / 11) * TAU;
      const on = (r, t) => [Math.cos(a) * r - Math.sin(a) * t, Math.sin(a) * r + Math.cos(a) * t];
      const slot = range(16).map((k) => { const q = (k / 16) * TAU; return on(0.64 + Math.cos(q) * 0.036, Math.sin(q) * 0.036 + Math.sign(Math.sin(q + 0.01)) * 0.06); });
      slotted.holes.push(polygon(slot.reverse()));
    });
    b.add("black", prism(slotted, 0.13, 0.012, { curve: 40 }), { at: [0, 0, -0.085] });
    range(11).forEach((i) => b.screw([Math.cos((i / 11) * TAU) * 0.64, Math.sin((i / 11) * TAU) * 0.64, 0.044], 0.02));
    b.add("steel", dial([[0.775, -0.1], [0.8, -0.1], [0.805, -0.09], [0.805, 0.05], [0.8, 0.058], [0.78, 0.058], [0.775, 0.05]].concat([[0.775, -0.1]]), 88));
    b.part({ order: 0.55, ex: [0, 0, 0.6], ...nod });
    b.add("lamp", dial([[0.57, -0.12], [0.71, -0.12], [0.71, -0.07], [0.57, -0.07]], 64));
    // rings of copper and steel, stepping in to the core
    b.part({ order: 0.7, ex: [0, 0, 1.15], ...nod });
    b.add("copper", dial([[0.445, -0.1], [0.5, -0.1], [0.5, 0.04], [0.492, 0.062], [0.4725, 0.072], [0.453, 0.062], [0.445, 0.04]], 88));
    b.part({ order: 0.75, ex: [0, 0, 1.4], ...nod });
    b.add("steel", dial([[0.37, -0.1], [0.44, -0.1], [0.44, 0.085], [0.43, 0.095], [0.385, 0.095], [0.335, 0.03], [0.335, -0.1]], 88));
    range(44).forEach((k) => { const a = (k / 44) * TAU; b.add("gunmetal", box(0.034, 0.012, 0.01, 0.003), { at: [Math.cos(a) * 0.41, Math.sin(a) * 0.41, 0.097], rot: [0, 0, a], small: true }); });
    // the core, under a steel mesh
    b.part({ order: 0.66, ex: [0, 0, 0.95], move: [GLOW, 0.05, 0, 0.05], dir: [1, 0, 0] });
    b.add("core", dial([[0, -0.1], [0.34, -0.1], [0.34, 0], ...range(7).map((k) => { const t = (k / 6) * (Math.PI / 2); return [0.335 * Math.cos(t), 0.045 * Math.sin(t)]; })], 48));
    b.part({ order: 0.8, ex: [0, 0, 1.65], ...nod });
    range(13).forEach((k) => {
      const x = (k - 6) * 0.052;
      const h = Math.sqrt(0.345 ** 2 - x * x);
      b.strut("gunmetal", [x, -h, 0.062], [x, h, 0.062], 0.0055, 5);
      b.strut("gunmetal", [-h, x, 0.069], [h, x, 0.069], 0.0055, 5);
    });
    // three brackets and the lens they hold
    range(3).forEach((i) => {
      const a = Math.PI / 2 + (i / 3) * TAU;
      b.part({ order: 0.84 + i * 0.03, ex: [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.8], ...nod });
      b.within({ rot: [0, 0, a] }, () => {
        b.add("steel", prism(rounded([[0.13, -0.045], [0.4, -0.032], [0.46, -0.06], [0.6, -0.06], [0.6, 0.06], [0.46, 0.06], [0.4, 0.032], [0.13, 0.045]], 0.025), 0.03, 0.008, { curve: 4 }), { at: [0, 0, 0.1] });
        b.add("steel", box(0.09, 0.09, 0.07, 0.01), { at: [0.545, 0, 0.07] });
        b.screw([0.545, 0, 0.129], 0.028, "brass");
      });
    });
    b.part({ order: 0.95, ex: [0, 0, 2.1], ...nod });
    b.add("steel", dial([[0.115, 0.08], [0.17, 0.08], [0.178, 0.09], [0.178, 0.14], [0.168, 0.152], [0.128, 0.152], [0.115, 0.135], [0.115, 0.08]], 56));
    b.add("core", dial([[0, 0.09], [0.116, 0.09], [0.116, 0.115], ...range(6).map((k) => { const t = (k / 5) * (Math.PI / 2); return [0.114 * Math.cos(t), 0.12 + 0.035 * Math.sin(t)]; })], 32));
  });
  // its supply cable
  b.part({ order: 0.3, ex: [0.5, 0, 0.2] });
  b.add("rubber", wire([[0.5, 1.15, -0.62], [0.82, 0.62, -0.74], [1.2, 0.37, -0.5], [1.36, 0.345, 0.05], [1.2, 0.345, 0.5], [0.96, 0.345, 0.86]], 0.055, { seg: 44, sides: 10 }));
  b.within({ at: [0.96, 0.375, 0.86], rot: [0, 0.6, 0] }, () => {
    b.add("steel", dial([[0, 0], [0.07, 0], [0.078, 0.01], [0.078, 0.13], [0.1, 0.145], [0.1, 0.24], [0.092, 0.25], [0.075, 0.25], [0.075, 0.2], [0, 0.2]], 28), { at: [0, 0.01, -0.06] });
    range(4).forEach((k) => b.add("copper", rod(0.012, 0.09, 0.004, 8), { at: [Math.cos((k / 4) * TAU + 0.78) * 0.035, 0.01 + Math.sin((k / 4) * TAU + 0.78) * 0.035, 0.13], rot: [Math.PI / 2, 0, 0] }));
  });
}

// ---------- NEXUS ----------
// A handheld console with a clip playing on it; behind, the clip as it's really delivered, cut into segments that
// arrive one after another.
function nexus(b) {
  plinth(b);
  b.within({ at: [0, FLOOR, 0.12], rot: [0, 0.32, 0] }, () => {
    b.part({ order: 0.02 });
    b.add("gunmetal", plate(rrect(1.96, 0.98, 0.16), 0.1, 0.03, { steps: 2, curve: 8 }));
    b.add("gunmetal", prism(rounded([[-0.5, 0.08], [0.34, 0.08], [0.2, 0.62], [0.12, 0.62], [-0.18, 0.36], [-0.36, 0.42], [-0.42, 0.36]], 0.05), 1.3, 0.02, { curve: 5 }), { at: [-0.65, 0, 0], rot: [0, Math.PI / 2, 0] });
    b.add("brass", box(1.3, 0.012, 0.014, 0.003), { at: [0, 0.104, 0.44], small: true });
    // the console, leaning back in its cradle
    b.within({ at: [0, 1.08, 0.24], rot: [-0.3, 0, 0] }, () => {
      b.part({ order: 0.24, ex: [0, 0.2, 0.5] });
      b.add("black", prism(rrect(2.26, 1.3, 0.07), 0.19, 0.03, { steps: 3, curve: 6 }), { at: [0, 0, -0.095] });
      range(14).forEach((k) => b.add("rubber", box(0.06, 0.012, 0.022, 0.004), { at: [-0.62 + k * 0.095, 0.648, 0.01], small: true }));
      b.part({ order: 0.44, ex: [0, 0.2, 0.85] });
      b.add("black", prism(rrect(2.08, 1.2, 0.05), 0.012, 0.004, { curve: 5 }), { at: [0, 0, 0.094] });
      b.add("screen", picture(1.92, 1.08), { at: [0, 0, 0.1075], small: true });
      for (const s of [-1, 1]) {
        // the grips
        b.part({ order: 0.34, ex: [s * 0.55, 0.2, 0.5] });
        const round = s > 0 ? [0.4, 0.05, 0.05, 0.4] : [0.05, 0.4, 0.4, 0.05];
        b.add("enamel", prism(rrect(0.58, 1.38, round), 0.25, 0.065, { steps: 4, curve: 12 }), { at: [s * 1.425, 0, -0.125], fine: 0.13 });
        b.add("black", prism(rrect(0.5, 0.1, s > 0 ? [0.045, 0.02, 0.02, 0.02] : [0.02, 0.045, 0.02, 0.02]), 0.15, 0.02, { curve: 5 }), { at: [s * 1.35, 0.665, -0.095] });
        b.add("black", prism(rounded([[-0.09, -0.08], [0.1, -0.08], [0.1, 0.05], [0.02, 0.09], [-0.09, 0.09]], 0.03), 0.42, 0.015, { curve: 4 }), { at: [s * 1.33 - 0.21, 0.6, -0.2], rot: [0, Math.PI / 2, 0] });
        // a stick
        const stick = [s * 1.425, s * -0.3 + 0.03, 0.125];
        b.part({ order: 0.62, ex: [s * 0.55, 0.2, 1.0], move: [ROCK, 0.11, s > 0 ? 0.3 : 0, 0.09], dir: [s * 0.6, 0.8, 0], pivot: [stick[0], stick[1], 0.1] });
        b.add("black", dial([[0, 0.02], [0.085, 0.02], [0.062, 0.06], [0.062, 0.09], [0.15, 0.105], [0.158, 0.118], [0.152, 0.136], [0.128, 0.142], [0.105, 0.128], [0, 0.124]], 40), { at: stick });
        b.part({ order: 0.5, ex: [s * 0.55, 0.2, 0.8] });
        b.add("steel", dial([[0.172, 0], [0.204, 0], [0.204, 0.008], [0.196, 0.016], [0.18, 0.016], [0.172, 0.008], [0.172, 0]], 48), { at: [stick[0], stick[1], 0.122] });
        b.add("rubber", dial([[0, 0], [0.174, 0], [0.174, 0.004], [0, 0.004]], 32), { at: [stick[0], stick[1], 0.122] });
        // speakers
        range(12).forEach((k) => b.add("ink", dial([[0, 0], [0.011, 0], [0.011, 0.002], [0, 0.002]], 8), { at: [s * 1.4 + ((k % 4) - 1.5) * 0.048, -0.52 + Math.floor(k / 4) * 0.042, 0.1255], small: true }));
        b.add("black", prism(rrect(0.075, 0.028, 0.013), 0.012, 0.004, { curve: 4 }), { at: [s * 1.235, 0.55, 0.12], small: true });
      }
      // directions on the left, actions on the right
      b.part({ order: 0.7, ex: [-0.55, 0.2, 1.1] });
      const [a, c] = [0.056, 0.168];
      b.add("black", prism(rounded([[-a, -c], [a, -c], [a, -a], [c, -a], [c, a], [a, a], [a, c], [-a, c], [-a, a], [-c, a], [-c, -a], [-a, -a]], 0.016), 0.05, 0.014, { curve: 4 }), { at: [-1.425, -0.2, 0.118] });
      range(4).forEach((k) => {
        const t = (k / 4) * TAU;
        b.part({ order: 0.72 + k * 0.04, ex: [0.55, 0.2, 1.1] });
        b.add("ceramic", dial([[0, 0], [0.062, 0], [0.062, 0.034], [0.054, 0.046], [0, 0.05]], 28), { at: [1.425 + Math.cos(t) * 0.118, 0.24 + Math.sin(t) * 0.118, 0.12] });
      });
    });
    // the clip in its segments
    const [w, h] = [1.32, 0.76];
    range(5).forEach((k) => {
      b.part({ order: 0.5 + k * 0.1, ex: [0.3 + k * 0.1, 0.3 + k * 0.12, 0], move: [PULSE, 0.12, -k * 0.11, 0.07] });
      b.within({ at: [-0.86 + k * 0.43, 2.12 + k * 0.17, -0.46 - k * 0.15], rot: [-0.12, 0, 0] }, () => {
        b.add("tint", prism(rrect(w, h, 0.06), 0.018, 0.004, { curve: 6 }));
        const frame = rrect(w + 0.03, h + 0.03, 0.074);
        frame.holes.push(rrect(w - 0.004, h - 0.004, 0.06));
        b.add("steel", prism(frame, 0.03, 0.006, { curve: 6 }), { at: [0, 0, -0.006] });
        b.add("ceramic", prism(rounded([[-0.075, -0.1], [0.1, 0], [-0.075, 0.1]], 0.025), 0.014, 0.004, { curve: 5 }), { at: [0, 0, 0.018] });
        range(5).forEach((j) => b.add(j <= k ? "ceramic" : "gunmetal", box(0.2, 0.014, 0.008, 0.003), { at: [-0.45 + j * 0.225, -0.29, 0.02], small: true }));
      });
    });
  });
}

// ---------- Hughes OneWeb ----------
// The earth, turning; satellites on the near-polar rings they really follow; and on the ground the two kinds of
// terminal that listen for them.
function hughes(b) {
  plinth(b);
  const C = [0, 2.04, -0.16];
  const R = 0.88;
  b.part({ order: 0.02 });
  b.add("gunmetal", lathe([[0, 0], [0.66, 0], [0.66, 0.045], [0.61, 0.08], [0.2, 0.12], [0.1, 0.2], [0.06, 0.34], [0.05, 0.5], [0, 0.5]], 64), { at: [C[0], FLOOR, C[2]] });
  b.add("brass", hoop(0.42, 0.44, 0.01, 0.003, 80), { at: [C[0], FLOOR + 0.094, C[2]], small: true });
  // the meridian arm that carries the axis
  const AXIS = 0.41; // the earth's own tilt
  b.part({ order: 0.12, ex: [0, 0.15, -0.2] });
  b.within({ at: C, rot: [0, 0, -AXIS] }, () => {
    b.add("steel", prism(sector(1.0, 1.055, Math.PI / 2 - 0.05, Math.PI * 1.5 + 0.05), 0.09, 0.012, { curve: 48 }), { at: [0, 0, -0.045] });
    for (const s of [-1, 1]) b.add("brass", lathe([[0, 0], [0.05, 0], [0.05, 0.05], [0.03, 0.065], [0.022, 0.16], [0, 0.16]], 24), { at: [0, s * 1.05, 0], rot: [s > 0 ? Math.PI : 0, 0, 0] });
  });
  // sea and land
  const turn = { move: [SPIN, 0.012, 0, 0], dir: [Math.sin(AXIS), Math.cos(AXIS), 0], pivot: C, alone: true };
  b.part({ order: 0.28, ex: [0, 0.3, 0.2], ...turn });
  b.within({ at: C, rot: [0, 0, -AXIS] }, () => {
    b.add("enamel", ball(R, 88));
    const step = 2.9;
    for (let lat = -84; lat <= 82; lat += step) {
      const n = Math.round((Math.cos((lat * Math.PI) / 180) * 360) / step);
      range(n).forEach((k) => {
        const lon = -180 + ((k + (Math.round(lat / step) % 2) * 0.5) / n) * 360;
        if (!isLand(lon, lat)) return;
        const [f, l] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
        const d = [Math.cos(f) * Math.sin(l), Math.sin(f), Math.cos(f) * Math.cos(l)];
        b.add("steel", polished(lathe([[0.0168, -0.002], [0.0145, 0.0065], [0, 0.009]], 6)), { at: d.map((x) => x * R), quat: toward(d), small: true, smooth: 80 });
      });
    }
  });
  // the orbits, all but over the poles, and what travels them
  range(6).forEach((k) => {
    const a = (k / 6) * Math.PI + 0.26;
    const r = 1.24 + (k % 2) * 0.05;
    const n = [Math.cos(a), 0.037, Math.sin(a)]; // 87.9 degrees to the equator
    const lift = [n[0] * 0.15, 0.6 + k * 0.16, n[2] * 0.15];
    b.part({ order: 0.42 + k * 0.05, ex: lift });
    b.add("brass", loop(r, 0.0062, 144, 5), { at: C, quat: toward(n), rot: undefined });
    const u = [Math.sin(a), 0, -Math.cos(a)];
    range(3).forEach((j) => {
      b.part({ order: 0.55 + k * 0.05, ex: lift, move: [SPIN, 0.018, j / 3 + k / 18, 0], dir: n, pivot: C });
      b.within({ at: [C[0] + u[0] * r, C[1], C[2] + u[2] * r], rot: [0, -a + Math.PI / 2, 0] }, () => {
        b.add("steel", box(0.085, 0.085, 0.06, 0.012));
        for (const s of [-1, 1]) {
          b.add("cell", box(0.008, 0.11, 0.17, 0.003), { at: [0, 0, s * 0.135], rot: [0, 0, 0] });
          b.add("brass", box(0.012, 0.012, 0.05, 0.002), { at: [0, 0, s * 0.045] });
        }
        b.add("ceramic", lathe([[0, 0], [0.012, 0], [0.034, 0.026], [0.03, 0.028], [0, 0.01]], 14), { at: [-0.043, 0, 0], rot: [0, 0, Math.PI / 2] });
      });
    });
  });
  // on the ground: a flat panel, steered without moving, and a dish
  b.part({ order: 0.72, ex: [-0.5, 0, 0.5] });
  b.within({ at: [-1.1, FLOOR, 0.86], rot: [0, 0.42, 0] }, () => {
    b.add("gunmetal", lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0.21, 0.05], [0.055, 0.07], [0.042, 0.12], [0.042, 0.42], [0, 0.42]], 36));
    b.add("gunmetal", box(0.14, 0.12, 0.1, 0.02), { at: [0, 0.42, 0] });
    b.within({ at: [0, 0.5, 0.02], rot: [0.75, 0, 0] }, () => {
      b.add("ceramic", plate(rrect(0.82, 0.82, 0.09), 0.075, 0.018, { steps: 2, curve: 6 }));
      b.add("black", plate(rrect(0.72, 0.72, 0.045), 0.008, 0.003, { curve: 5 }), { at: [0, 0.072, 0] });
      range(100).forEach((k) => b.add("brass", box(0.044, 0.004, 0.044, 0.001), { at: [((k % 10) - 4.5) * 0.066, 0.081, (Math.floor(k / 10) - 4.5) * 0.066], small: true }));
    });
  });
  b.part({ order: 0.78, ex: [0.5, 0, 0.5] });
  b.within({ at: [1.12, FLOOR, 0.84], rot: [0, -0.5, 0] }, () => {
    b.add("gunmetal", lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0.21, 0.05], [0.07, 0.08], [0.05, 0.13], [0.05, 0.46], [0, 0.46]], 36));
    b.add("gunmetal", box(0.13, 0.16, 0.13, 0.025), { at: [0, 0.5, -0.03] });
    b.within({ at: [0, 0.6, 0.03], rot: [0.72, 0, 0] }, () => {
      const bowl = range(13).map((k) => [(k / 12) * 0.46, (k / 12) ** 2 * 0.15]);
      b.add("ceramic", lathe([...bowl.map(([r, h]) => [r, h - 0.02]), [0.472, 0.136], [0.472, 0.154], ...bowl.reverse()], 64));
      range(3).forEach((k) => { const t = (k / 3) * TAU + 0.52; b.strut("steel", [Math.cos(t) * 0.42, 0.125, Math.sin(t) * 0.42], [0, 0.42, 0], 0.009, 8); });
      b.add("brass", lathe([[0, 0.33], [0.03, 0.33], [0.042, 0.37], [0.042, 0.44], [0.03, 0.455], [0, 0.455]], 24));
    });
  });
}

// ---------- PlacementIQ ----------
// From campus to company: the books and the cap, the résumé with its missing keywords marked, and the briefcase.
function placementiq(b) {
  plinth(b);
  // the briefcase
  b.within({ at: [0.42, FLOOR, -0.42], rot: [0, -0.24, 0] }, () => {
    const [W, H, D] = [2.0, 1.46, 0.5];
    b.part({ order: 0.04 });
    b.add("leather", prism(rrect(W, H, 0.11), D, 0.05, { steps: 3, curve: 8 }), { at: [0, H / 2 + 0.03, -D / 2] });
    for (const x of [-0.8, 0.8]) for (const z of [-0.16, 0.16]) b.add("brass", lathe([[0, 0], [0.035, 0], [0.045, 0.012], [0.04, 0.035], [0, 0.035]], 18), { at: [x, 0, z], small: true });
    // the flap, a piping round its edge, the stitches inside it
    b.part({ order: 0.2, ex: [0, 0.25, 0.4] });
    const flap = (k) => { const [x, y, r] = [W / 2 - 0.035 - k, H / 2 - k, 0.1]; return rounded([[x, y - 0.02], [x, -0.12 + k], [0.42, -0.2 + k], [-0.42, -0.2 + k], [-x, -0.12 + k], [-x, y - 0.02]], r); };
    b.add("leather", prism(flap(0), 0.032, 0.012, { steps: 2, curve: 7 }), { at: [0, H / 2 + 0.03, D / 2 - 0.006] });
    const outline = flap(0.045).getPoints(7);
    const run = outline.map((p, i) => Math.hypot(p.x - outline[Math.max(0, i - 1)].x, p.y - outline[Math.max(0, i - 1)].y));
    let gone = 0;
    let next = 0;
    outline.forEach((p, i) => {
      if (!i) return;
      const q = outline[i - 1];
      for (; next < gone + run[i]; next += 0.052) {
        const t = (next - gone) / run[i];
        b.add("edge", box(0.03, 0.008, 0.006, 0.002), { at: [mix(q.x, p.x, t), mix(q.y, p.y, t) + H / 2 + 0.03, D / 2 + 0.0265], rot: [0, 0, Math.atan2(p.y - q.y, p.x - q.x)], small: true });
      }
      gone += run[i];
    });
    // straps and locks
    for (const s of [-1, 1]) {
      b.part({ order: 0.34, ex: [s * 0.2, 0.2, 0.75] });
      b.add("strap", prism(rrect(0.15, 1.0, 0.03), 0.02, 0.007, { curve: 4 }), { at: [s * 0.56, H / 2 + 0.05, D / 2 + 0.024] });
      b.part({ order: 0.5, ex: [s * 0.2, 0.2, 1.0] });
      const buckle = rrect(0.23, 0.2, 0.035);
      buckle.holes.push(rrect(0.165, 0.13, 0.02));
      b.add("brass", prism(buckle, 0.028, 0.009, { curve: 5 }), { at: [s * 0.56, 0.42, D / 2 + 0.03] });
      b.add("brass", box(0.018, 0.17, 0.018, 0.006), { at: [s * 0.56, 0.435, D / 2 + 0.056] });
    }
    b.add("brass", prism(rrect(0.24, 0.17, 0.03), 0.03, 0.009, { curve: 5 }), { at: [0, 0.6, D / 2 + 0.024] });
    b.add("ink", dial([[0, 0], [0.022, 0], [0.022, 0.003], [0, 0.003]], 16), { at: [0, 0.61, D / 2 + 0.054], small: true });
    // the handle
    b.part({ order: 0.6, ex: [0, 0.7, 0] });
    b.add("strap", wire([[-0.3, 0.03, 0], [-0.285, 0.15, 0], [-0.2, 0.215, 0], [0, 0.232, 0], [0.2, 0.215, 0], [0.285, 0.15, 0], [0.3, 0.03, 0]], 0.036, { seg: 36, sides: 12 }), { at: [0, H + 0.03, 0] });
    for (const s of [-1, 1]) b.add("brass", box(0.12, 0.05, 0.13, 0.014), { at: [s * 0.3, H + 0.045, 0] });
  });
  // the books and the cap
  b.within({ at: [-1.0, FLOOR, 0.42], rot: [0, 0.3, 0] }, () => {
    const pile = [["enamel", 1.02, 0.76, 0.17, 0.05], ["ceramic", 0.98, 0.72, 0.13, -0.1], ["cloth", 0.92, 0.68, 0.15, 0.12]];
    let y = 0;
    pile.forEach(([surface, w, d, h, turn], i) => {
      b.part({ order: 0.1 + i * 0.12, ex: [-0.3, 0.25 + i * 0.25, 0.2] });
      b.within({ at: [0, y, 0], rot: [0, turn, 0] }, () => {
        for (const at of [0.011, h - 0.011]) b.add(surface, box(w, 0.022, d, 0.008), { at: [0, at, 0] });
        b.add(surface, box(0.024, h, d, 0.011), { at: [-w / 2 + 0.004, h / 2, 0] });
        range(5).forEach((k) => b.add(k % 2 ? "edge" : "paper", box(w - 0.05, (h - 0.044) / 5, d - 0.04, 0.002), { at: [0.004, 0.022 + ((k + 0.5) * (h - 0.044)) / 5, 0] }));
      });
      y += h;
    });
    b.part({ order: 0.62, ex: [-0.2, 1.2, 0.3] });
    b.within({ at: [0.02, y, 0], rot: [0.1, 0.5, -0.07] }, () => {
      b.add("cap", lathe([[0.34, 0], [0.365, 0.005], [0.375, 0.03], [0.36, 0.14], [0.31, 0.23], [0, 0.26], [0, 0.24], [0.3, 0.2], [0.34, 0.12], [0.34, 0]], 44));
      b.add("cap", plate(rrect(1.12, 1.12, 0.02), 0.032, 0.008, { curve: 3 }), { at: [0, 0.255, 0] });
      b.add("thread", lathe([[0, 0], [0.036, 0], [0.036, 0.012], [0.02, 0.024], [0, 0.026]], 20), { at: [0, 0.287, 0] });
      // the tassel, over the front corner
      b.add("thread", wire([[0, 0.3, 0], [0.2, 0.302, 0.2], [0.44, 0.302, 0.44], [0.545, 0.295, 0.545], [0.575, 0.24, 0.575], [0.578, 0.12, 0.578]], 0.0105, { seg: 30, sides: 6 }));
      b.add("thread", lathe([[0, 0], [0.026, 0.005], [0.031, 0.03], [0.026, 0.055], [0, 0.06]], 14), { at: [0.578, 0.07, 0.578] });
      range(16).forEach((k) => {
        const t = (k / 16) * TAU;
        const r = k % 2 ? 0.02 : 0.012;
        b.strut("thread", [0.578 + Math.cos(t) * r * 0.8, 0.09, 0.578 + Math.sin(t) * r * 0.8], [0.578 + Math.cos(t) * r * 2.1, -0.14 - (k % 3) * 0.012, 0.578 + Math.sin(t) * r * 2.1], 0.0058, 5);
      });
    });
  });
  // the résumé
  b.within({ at: [0.62, FLOOR, 0.92], rot: [0, -0.16, 0] }, () => {
    b.part({ order: 0.7, ex: [0.25, 0.2, 0.7] });
    b.add("glass", box(1.0, 0.03, 0.42, 0.008), { at: [0, 0.021, 0] });
    b.within({ at: [0, 0.05, 0.03], rot: [-0.3, 0, 0] }, () => {
      b.add("glass", prism(rrect(0.98, 1.2, 0.03), 0.022, 0.006, { curve: 4 }), { at: [0, 0.6, -0.04] });
      b.add("glass", box(0.98, 0.03, 0.09, 0.008), { at: [0, 0.0, 0.01] });
      b.part({ order: 0.84, ex: [0.25, 0.6, 1.0] });
      b.add("paper", prism(rrect(0.86, 1.13, 0.008), 0.01, 0.002, { curve: 2 }), { at: [0, 0.585, -0.014] });
      b.add("print", picture(0.856, 1.126), { at: [0, 0.585, -0.0025], small: true });
    });
  });
}

// This site's own square holds the processor (src/scene/Miniature.tsx); here is only what it stands on.
function site(b) {
  plinth(b);
  b.part();
  b.add("steel", lathe([[0, 0], [0.62, 0], [0.62, 0.05], [0.57, 0.1], [0.2, 0.16], [0.11, 0.26], [0.085, 0.5], [0.08, 1.2], [0, 1.2]], 56), { at: [0, FLOOR, 0] });
}

export const OBJECTS = [recoverops, vigileai, echo, mark, nexus, hughes, placementiq, site];
export const SHARED = [plinth, isLand]; // what more than one of them is built with
