import Link from 'next/link';

// SSG: this page never reads data, so Next builds it ONCE at build time and serves the same HTML.
export const dynamic = 'force-static';
export const metadata = { title: 'Quizzes and assignments · Learning Platform' };

export default function QuizGuide() {
  return (
    <div className="hero">
      <div>
        <span className="pill sun">Quizzes · Assignments</span>
        <h1 style={{ margin: '18px 0' }}>Test what you learned.</h1>
        <p>Take timed quizzes, follow the live leaderboard, and hand in assignments to get graded.</p>
        <div className="row" style={{ marginTop: 26 }}>
          <Link href="/quizzes"><button>Browse quizzes</button></Link>
          <Link href="/assignments"><button className="outline">See assignments</button></Link>
        </div>
      </div>
      <div className="card stack">
        <h3>How it works</h3>
        <p className="muted">Pick a quiz and answer before the timer runs out. Your score moves on the live leaderboard as classmates answer.</p>
        <p className="muted">For an assignment, write your answer before the deadline. Your instructor grades it and you get a notification.</p>
        <p className="muted">Only students can submit work. Instructors create quizzes and assignments and grade submissions.</p>
      </div>
    </div>
  );
}
