export type Category = "Programming" | "Data" | "Security" | "Design";
export const CATEGORIES: Category[] = ["Programming", "Data", "Security", "Design"];

export type Course = {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: Category;
  lessons: number;
  color: "teal" | "amber" | "violet" | "coral";
  instructorId: string;
};

export function formatMoney(amount: number, currency = "EGP") {
  return `${currency} ${amount.toLocaleString("en-US")}`;
}

/** Shown while a course name is loading, or if the Course service cannot be reached. */
export function placeholderCourse(id: string): Course {
  return { _id: id, title: "Course", description: "", price: 0, category: "Programming", lessons: 0, color: "teal", instructorId: "" };
}
