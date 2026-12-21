// ONE place for every backend address. By default everything goes through the API Gateway
// (port 8080), which forwards /api/<service>/... to the right NestJS service.
// Server code (SSR / ISR / SSG pages) uses the plain names; browser code uses the NEXT_PUBLIC_ ones.
// Any single service can still be pointed somewhere else with its own variable (see .env.example).
const GATEWAY = process.env.API_URL ?? "http://localhost:8080/api";
const PUBLIC_GATEWAY = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";

export const API_URL = GATEWAY;
export const PUBLIC_API_URL = PUBLIC_GATEWAY;
/** The gateway without "/api": WebSockets (chat) connect here. */
export const GATEWAY_ROOT = PUBLIC_GATEWAY.replace(/\/api\/?$/, "");

// Enrollment and payment
export const ENROLLMENT_URL = process.env.ENROLLMENT_URL ?? GATEWAY;
export const PAYMENT_URL = process.env.PAYMENT_URL ?? GATEWAY;
export const PUBLIC_ENROLLMENT_URL = process.env.NEXT_PUBLIC_ENROLLMENT_URL ?? PUBLIC_GATEWAY;
export const PUBLIC_PAYMENT_URL = process.env.NEXT_PUBLIC_PAYMENT_URL ?? PUBLIC_GATEWAY;

// Progress and notifications
export const PROGRESS_URL = process.env.PROGRESS_URL ?? GATEWAY;
export const NOTIFICATION_URL = process.env.NOTIFICATION_URL ?? GATEWAY;
export const PUBLIC_PROGRESS_URL = process.env.NEXT_PUBLIC_PROGRESS_URL ?? PUBLIC_GATEWAY;
export const PUBLIC_NOTIFICATION_URL = process.env.NEXT_PUBLIC_NOTIFICATION_URL ?? PUBLIC_GATEWAY;

// Lessons and Q&A
export const LESSON_URL = process.env.LESSON_URL ?? GATEWAY;
export const PUBLIC_QA_URL = process.env.NEXT_PUBLIC_QA_URL ?? PUBLIC_GATEWAY;

// Live sessions and chat
export const LIVE_SESSION_URL = process.env.LIVE_SESSION_URL ?? GATEWAY;
/** When set, chat talks to the chat service directly (HTTP and WebSocket on the same address). */
export const DIRECT_CHAT_URL = process.env.NEXT_PUBLIC_CHAT_URL;

/** Cookie that holds the login token. Every page of the platform reads this one cookie. */
export const TOKEN_COOKIE = "lp_token";
