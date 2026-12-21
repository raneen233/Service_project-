// Small label on every page saying which Next.js rendering method built it.
const styles = {
  CSR: "bg-amber-soft text-[#7A5200]",
  SSR: "bg-coral-soft text-[#8A2D0B]",
  SSG: "bg-teal-soft text-teal-dark",
  ISR: "bg-violet-soft text-violet",
};

export default function RenderBadge({ method, note }: { method: keyof typeof styles; note: string }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${styles[method]}`}>
      {method} · {note}
    </span>
  );
}
