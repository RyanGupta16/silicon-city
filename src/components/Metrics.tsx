// Key figures in a row, each on its own rule in the project's colour.
export default function Metrics({ list }: { list: { value: string; label: string }[] }) {
  return (
    <dl className="mt-6 grid grid-cols-3 gap-x-4 sm:mt-7 sm:gap-x-6">
      {list.map((m) => (
        <div key={m.label} className="flex flex-col-reverse justify-end border-t-2 border-(--hue) pt-2.5">
          <dt className="mt-1 text-[13px] leading-snug text-muted sm:text-sm">{m.label}</dt>
          <dd className="whitespace-nowrap text-xl font-medium leading-tight tracking-tight tabular-nums sm:text-2xl">{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}
