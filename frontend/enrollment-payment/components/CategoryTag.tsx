import type { Course } from "@/lib/courses";

const tag: Record<Course["category"], string> = {
  Programming: "bg-teal-soft text-teal-dark",
  Data: "bg-violet-soft text-violet",
  Security: "bg-coral-soft text-[#8A2D0B]",
  Design: "bg-amber-soft text-[#7A5200]",
};

export default function CategoryTag({ category }: { category: Course["category"] }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tag[category]}`}>{category}</span>;
}
