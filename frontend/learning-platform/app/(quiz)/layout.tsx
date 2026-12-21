import './quiz.css';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/quiz/auth';

// Quizzes and assignments keep their own look (quiz.css is scoped to .quiz-app),
// but they now share the platform's header, footer and single login.
export default function QuizLayout({ children }: { children: ReactNode }) {
  return (
    <div className="quiz-app">
      <AuthProvider>
        <main>{children}</main>
      </AuthProvider>
    </div>
  );
}
