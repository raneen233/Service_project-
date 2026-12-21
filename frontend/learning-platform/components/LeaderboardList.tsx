import type { LeaderboardRow } from "@/lib/types";

const medal = ["bg-amber text-ink", "bg-line text-ink", "bg-[#E7C9A8] text-ink"];

export default function LeaderboardList({ rows, me }: { rows: LeaderboardRow[]; me?: string }) {
  if (rows.length === 0) return <p className="py-4 text-sm text-muted">No learners yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.studentId} className="flex items-center gap-3 py-3">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${medal[r.rank - 1] ?? "bg-paper text-muted"} ${r.studentId === me ? "!bg-teal !text-white" : ""}`}>
            {r.rank}
          </span>
          <span className="flex-1 text-sm">{r.label}{r.studentId === me && " (you)"}</span>
          <span className="text-sm text-muted">{r.lessons} lessons</span>
          <span className="w-16 text-right font-bold">{r.points.toLocaleString("en-US")}</span>
        </li>
      ))}
    </ul>
  );
}
