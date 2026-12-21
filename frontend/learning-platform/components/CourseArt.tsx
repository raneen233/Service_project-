import type { Course } from "@/lib/courses";

const palette = {
  teal: { bg: "bg-teal-soft", circle: "bg-teal", square: "bg-amber" },
  amber: { bg: "bg-amber-soft", circle: "bg-amber", square: "bg-ink" },
  violet: { bg: "bg-violet-soft", circle: "bg-violet", square: "bg-amber-soft" },
  coral: { bg: "bg-coral-soft", circle: "bg-coral", square: "bg-ink" },
};

export default function CourseArt({ course, className = "h-28" }: { course: Course; className?: string }) {
  const p = palette[course.color] ?? palette.teal;
  const flip = course._id.charCodeAt(course._id.length - 1) % 2 === 0;
  return (
    <div className={`relative overflow-hidden ${p.bg} ${className}`}>
      <div className={`absolute -top-10 h-32 w-32 rounded-full ${p.circle} ${flip ? "left-6" : "-right-6"}`} />
      <div className={`absolute bottom-5 h-14 w-16 rounded-2xl ${p.square} ${flip ? "right-8" : "left-6"}`} />
    </div>
  );
}
