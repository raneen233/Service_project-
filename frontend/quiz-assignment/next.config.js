const QUIZ = process.env.QUIZ_URL || 'http://localhost:3007';
const ASSIGNMENT = process.env.ASSIGNMENT_URL || 'http://localhost:3008';

module.exports = {
  // no gzip, so the live leaderboard (Server-Sent Events) is delivered immediately
  compress: false,
  async rewrites() {
    return [
      { source: '/api/quiz/:path*', destination: `${QUIZ}/:path*` },
      { source: '/api/assignment/:path*', destination: `${ASSIGNMENT}/:path*` },
    ];
  },
};
