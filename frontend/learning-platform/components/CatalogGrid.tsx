"use client";
import Link from "next/link";
import { useState } from "react";
import CategoryTag from "@/components/CategoryTag";
import CourseArt from "@/components/CourseArt";
import RenderBadge from "@/components/RenderBadge";
import { CATEGORIES, formatMoney, type Category, type Course } from "@/lib/courses";

export type CatalogItem = { course: Course; rating: number; reviews: number };

export default function CatalogGrid({ items, updatedAt, failed }: { items: CatalogItem[]; updatedAt: string; failed: boolean }) {
  const [category, setCategory] = useState<Category | "All">("All");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    ({ course }) =>
      (category === "All" || course.category === category) && course.title.toLowerCase().includes(q),
  );

  return (
    <section id="catalog" className="mx-auto max-w-6xl px-6 pb-16 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-4xl font-bold">Course catalog</h2>
          <p className="mt-2 text-sm text-muted">Refreshed every 60 seconds · last updated {updatedAt}</p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses"
          aria-label="Search courses"
          className="w-full rounded-xl border border-muted/50 bg-white px-4 py-3 text-sm sm:w-64"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(["All", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              category === c ? "border-ink bg-ink text-white" : "border-muted/50 bg-white hover:border-ink"
            }`}
          >
            {c}
          </button>
        ))}
        <span className="ml-auto">
          <RenderBadge method="CSR" note="filtering happens in your browser" />
        </span>
      </div>

      {failed && (
        <p className="mt-6 rounded-xl bg-coral-soft px-4 py-3 text-sm text-[#8A2D0B]">
          The Course service could not be reached when this page was built. It will retry within a minute.
        </p>
      )}
      {!failed && shown.length === 0 && <p className="mt-8 text-muted">No courses match your search.</p>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ course, rating, reviews }) => (
          <Link
            key={course._id}
            href={`/courses/${course._id}`}
            className="overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-md"
          >
            <CourseArt course={course} />
            <div className="p-5">
              <CategoryTag category={course.category} />
              <h3 className="mt-3 font-heading text-xl font-bold">{course.title}</h3>
              <div className="mt-2 flex items-center justify-between text-sm text-muted">
                <span>
                  {course.lessons} lessons ·{" "}
                  {reviews > 0 ? <><span className="text-amber">★</span> {rating.toFixed(1)}</> : "New"}
                </span>
                <span className="font-heading text-base font-bold text-ink">{formatMoney(course.price)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
