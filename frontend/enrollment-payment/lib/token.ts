// Helpers for the login token (a JWT). The backend services verify it;
// the frontend only reads who is logged in, to show it on screen.
export type TokenUser = { userId: string; role: string; exp?: number };

export function decodeToken(token: string | undefined | null): TokenUser | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = typeof atob === "function" ? atob(payload) : Buffer.from(payload, "base64").toString("utf8");
    const data = JSON.parse(json);
    if (!data.userId || !data.role) return null;
    if (data.exp && data.exp * 1000 < Date.now()) return null; // expired
    return data;
  } catch {
    return null;
  }
}
