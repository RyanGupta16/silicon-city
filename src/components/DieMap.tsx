import { projects } from "@/content/projects";
import { DIE_SEED, DIE_SIZE, generateFloorplan } from "@/scene/floorplan";

const plan = generateFloorplan(DIE_SEED);
const H = DIE_SIZE / 2;
const id = (i: number) => String(i + 1).padStart(2, "0");

// Floorplan station: a schematic of the real die layout (same seed as the 3D scene) with a labelled legend.
// Top-down, x → right, z → down, matching the scene's contact (top-down) view.
export default function DieMap() {
  return (
    <div className="pointer-events-auto w-full max-w-2xl border border-white/10 bg-wafer/85 backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-3 font-mono text-[11px] tracking-widest">
        <span className="text-copper">FLOORPLAN · RG-2026</span>
        <span className="text-muted">DIE 24.000 × 24.000 mm · 7 BLOCKS · SEED {DIE_SEED}</span>
      </header>

      <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <svg viewBox={`${-H - 1} ${-H - 1} ${DIE_SIZE + 2} ${DIE_SIZE + 2}`} className="w-full" role="img" aria-label="Die floorplan with seven project districts">
          <rect x={-H} y={-H} width={DIE_SIZE} height={DIE_SIZE} fill="none" stroke="var(--copper)" strokeWidth={0.12} />
          {plan.pads.map((p, i) => (
            <rect key={i} x={p.x - 0.22} y={p.z - 0.22} width={0.44} height={0.44} fill="var(--copper)" opacity={0.45} />
          ))}
          {plan.districts.map((r, i) => (
            <a key={i} href={`#d${i}`}>
              <g className="group">
                <rect
                  x={r.x}
                  y={r.z}
                  width={r.w}
                  height={r.d}
                  className="fill-copper/5 stroke-copper transition-colors group-hover:fill-pulse/15 group-hover:stroke-pulse"
                  strokeWidth={0.1}
                />
                {/* corner brackets, as etched on the die */}
                <path
                  d={`M${r.x} ${r.z + 0.9}V${r.z}H${r.x + 0.9} M${r.x + r.w - 0.9} ${r.z}H${r.x + r.w}V${r.z + 0.9} M${r.x + r.w} ${r.z + r.d - 0.9}V${r.z + r.d}H${r.x + r.w - 0.9} M${r.x + 0.9} ${r.z + r.d}H${r.x}V${r.z + r.d - 0.9}`}
                  fill="none"
                  className="stroke-pulse"
                  strokeWidth={0.22}
                />
                <text
                  x={r.x + r.w / 2}
                  y={r.z + r.d / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-ink font-mono"
                  fontSize={1.7}
                >
                  {id(i)}
                </text>
                <text
                  x={r.x + r.w / 2}
                  y={r.z + r.d / 2 + 1.5}
                  textAnchor="middle"
                  className="fill-copper font-mono"
                  fontSize={0.75}
                >
                  {projects[i].district.part}
                </text>
              </g>
            </a>
          ))}
        </svg>

        <ol className="divide-y divide-white/10 border-y border-white/10 font-mono">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <a href={`#d${i}`} className="group grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 py-2.5 hover:bg-white/5">
                <span className="text-xs text-pulse">{id(i)}</span>
                <span>
                  <span className="block font-sans text-sm font-semibold text-ink group-hover:text-pulse">{p.title}</span>
                  <span className="block text-[11px] tracking-widest text-muted">
                    {p.district.part} · {p.district.name.toUpperCase()}
                  </span>
                </span>
                <span className="text-[11px] text-muted group-hover:text-pulse">→</span>
              </a>
            </li>
          ))}
        </ol>
      </div>

      <footer className="border-t border-white/10 px-5 py-3 font-mono text-[11px] tracking-widest text-muted">
        EACH BLOCK IS A PROJECT · SCROLL TO TOUR THEM · CLICK A BLOCK OR LABEL TO ENTER
      </footer>
    </div>
  );
}
