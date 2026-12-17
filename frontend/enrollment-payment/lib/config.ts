// Addresses of the two backend services.
// Server-side code (SSR / ISR pages) uses ENROLLMENT_URL / PAYMENT_URL;
// browser code (CSR pages) uses the NEXT_PUBLIC_ versions.
export const ENROLLMENT_URL = process.env.ENROLLMENT_URL ?? "http://localhost:3005";
export const PAYMENT_URL = process.env.PAYMENT_URL ?? "http://localhost:3006";
export const PUBLIC_ENROLLMENT_URL = process.env.NEXT_PUBLIC_ENROLLMENT_URL ?? "http://localhost:3005";
export const PUBLIC_PAYMENT_URL = process.env.NEXT_PUBLIC_PAYMENT_URL ?? "http://localhost:3006";

/** Cookie that holds the login token, so both the browser and the server can read it. */
export const TOKEN_COOKIE = "lp_token";
