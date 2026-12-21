export type CourseProgress = {
  studentId: string;
  courseId: string;
  completedCount: number;
  totalLessons: number;
  percentage: number;
  scores: { type: "quiz" | "assignment"; refId: string; score: number; maxScore: number; date: string }[];
  averageScore: number | null;
};

export type AppNotification = {
  _id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
};

export type LeaderboardRow = { rank: number; studentId: string; label: string; lessons: number; points: number };

export function timeAgo(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} minutes ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  return `${Math.floor(s / 86400)} days ago`;
}
