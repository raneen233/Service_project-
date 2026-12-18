export default function StatusPill({ status }: { status: string }) {
  const style =
    status === "succeeded" ? "bg-teal-soft text-teal-dark" : status === "failed" ? "bg-coral-soft text-[#8A2D0B]" : "bg-amber-soft text-[#7A5200]";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{status}</span>;
}
