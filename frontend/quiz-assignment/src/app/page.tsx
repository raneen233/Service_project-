import HomeActions from '@/components/HomeActions';
import LoginCard from '@/components/LoginCard';

// SSG: this page never reads data, so Next builds it ONCE at build time and serves the same HTML.
export const dynamic = 'force-static';
export const metadata = { title: 'Learning Platform · Home' };

export default function Home() {
  return (
    <div className="hero">
      <div>
        <span className="pill sun">Live classes · Chat · Quizzes</span>
        <h1 style={{ margin: '18px 0' }}>Learn with your<br />instructors, live.</h1>
        <p>Take timed quizzes, follow the live leaderboard, and hand in assignments to get graded.</p>
        <HomeActions />
      </div>
      <LoginCard />
    </div>
  );
}
