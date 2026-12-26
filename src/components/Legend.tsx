// The key to the city, drawn as a map key: what each kind of building stands for.
const wall = "var(--ink)";
const box = (x: number, y: number, w: number, h: number) => {
  // a small block in isometric projection: left wall, right wall, roof
  const d = w / 2;
  return (
    <>
      <path d={`M${x} ${y}l${w} ${d}v${h}l${-w} ${-d}z`} fill={wall} opacity="0.35" />
      <path d={`M${x + w} ${y + d}l${w} ${-d}v${h}l${-w} ${d}z`} fill={wall} opacity="0.7" />
      <path d={`M${x} ${y}l${w} ${-d}l${w} ${d}l${-w} ${d}z`} fill={wall} />
    </>
  );
};
const GLYPHS = {
  glass: (
    <>
      {box(9, 13, 11, 25)}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M9 ${19 + i * 5}l11 5.5l11 -5.5`} fill="none" stroke="var(--paper)" strokeWidth="1.4" />
      ))}
    </>
  ),
  stone: (
    <>
      {box(5, 28, 15, 11)}
      {box(9, 18, 11, 11)}
      {box(13, 9, 7, 10)}
    </>
  ),
  round: (
    <>
      <path d="M9 13v24a11 5.5 0 0 0 22 0v-24z" fill={wall} opacity="0.5" />
      <ellipse cx="20" cy="13" rx="11" ry="5.5" fill={wall} />
    </>
  ),
  brick: <>{box(3, 28, 17, 9)}</>,
  garden: (
    <>
      <path d="M3 33l17 -8.5l17 8.5l-17 8.5z" fill={wall} opacity="0.3" />
      {[[12, 30], [20, 26], [28, 30], [20, 34]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <path d={`M${x} ${y + 3}v-5`} stroke={wall} strokeWidth="1.2" />
          <circle cx={x} cy={y - 5} r="4.2" fill={wall} opacity="0.85" />
        </g>
      ))}
    </>
  ),
};
const KEY: [keyof typeof GLYPHS, string, string][] = [
  ["glass", "Glass towers", "TypeScript and JavaScript"],
  ["stone", "Stone towers", "Python"],
  ["round", "Round towers", "SQL"],
  ["brick", "Brick workshops", "HTML, shell scripts and the rest"],
  ["garden", "Gardens", "Stylesheets, a tree for every 25 lines"],
];

export default function Legend() {
  return (
    <ul className="mt-6 grid gap-x-6 gap-y-3 sm:mt-7 sm:gap-y-4">
      {KEY.map(([glyph, name, what]) => (
        <li key={glyph} className="flex items-center gap-4">
          <svg viewBox="0 0 40 46" aria-hidden className="h-9 w-8 shrink-0 sm:h-11 sm:w-10">
            {GLYPHS[glyph]}
          </svg>
          <span>
            <span className="block font-medium leading-tight">{name}</span>
            <span className="block text-sm text-muted sm:text-base">{what}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
