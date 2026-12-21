"use client";
// Course names for pages that only know a course id (checkout, chat room).
// One request to the Course service, shared by every component on the page.
import { useEffect, useState } from "react";
import { PUBLIC_API_URL } from "./config";
import { placeholderCourse, type Course } from "./courses";

let cache: Record<string, Course> | null = null;
let pending: Promise<void> | null = null;

function load() {
  if (cache) return Promise.resolve();
  pending ??= fetch(`${PUBLIC_API_URL}/courses`)
    .then((r) => (r.ok ? r.json() : []))
    .then((list: Course[]) => {
      cache = Object.fromEntries(list.map((c) => [c._id, c]));
    })
    .catch(() => {
      pending = null; // try again on the next page
    });
  return pending;
}

export function useCourses(): Record<string, Course> {
  const [map, setMap] = useState<Record<string, Course>>(cache ?? {});
  useEffect(() => {
    let alive = true;
    load().then(() => alive && cache && setMap(cache));
    return () => { alive = false; };
  }, []);
  return map;
}

export function useCourse(id: string): Course {
  return useCourses()[id] ?? placeholderCourse(id);
}
