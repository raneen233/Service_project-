import type { Course } from "@/lib/courses";

// The coloured shapes at the top of each course card, as in the design.
const palette: Record<Course["category"], { bg: string; circle: string; square: string }> = {
  Programming: { bg: "bg-teal-soft", circle: "bg-teal", square: "bg-amber" },
  Data: { bg: "bg-violet-soft", circle: "bg-violet", square: "bg-amber-soft" },
  Security: { bg: "bg-coral-soft", circle: "bg-coral", square: "bg-ink" },
  Design: { bg: "bg-amber-soft", circle: "bg-teal", square: "bg-coral-soft" },
};

export default function CourseArt({ course, className = "h-28" }: { course: Course; className?: string }) {
  const p = palette[course.category];
  const flip = Number(course.id.replace(/\D/g, "") || 0) % 2 === 0;
  return (
    <div className={`relative overflow-hidden ${p.bg} ${className}`}>
      <div className={`absolute -top-10 h-32 w-32 rounded-full ${p.circle} ${flip ? "left-6" : "-right-6"}`} />
      <div className={`absolute bottom-5 h-14 w-16 rounded-2xl ${p.square} ${flip ? "right-8" : "left-6"}`} />
    </div>
  );
}
