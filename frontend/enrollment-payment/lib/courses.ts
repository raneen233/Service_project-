// TEMPORARY course list, taken from the team's design, until the Course service exists.
// Only names and categories live here. Prices always come from the Payment service,
// and enrollment numbers from the Enrollment service.
export type Course = {
  id: string;
  title: string;
  category: "Programming" | "Data" | "Security" | "Design";
  lessons: number;
};

export const COURSES: Course[] = [
  { id: "c1", title: "Web Development with Next.js", category: "Programming", lessons: 24 },
  { id: "c2", title: "Microservices with NestJS", category: "Programming", lessons: 18 },
  { id: "c3", title: "Databases with MongoDB", category: "Data", lessons: 14 },
  { id: "c4", title: "Intro to Machine Learning", category: "Data", lessons: 20 },
  { id: "c5", title: "Web Security Basics", category: "Security", lessons: 12 },
  { id: "c6", title: "UX Design Fundamentals", category: "Design", lessons: 16 },
];

export function courseById(id: string): Course {
  return COURSES.find((c) => c.id === id) ?? { id, title: `Course ${id}`, category: "Programming", lessons: 0 };
}

export function formatMoney(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString("en-US")}`;
}
