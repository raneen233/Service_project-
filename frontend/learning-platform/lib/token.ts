// Helpers for the login token (a JWT). The backend services verify it;
// the frontend only reads who is logged in, to show it on screen.
export type TokenUser = { userId: string; role: string; name?: string; exp?: number };

export function decodeToken(token: string | undefined | null): TokenUser | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    let json: string;
    if (typeof atob === "function") {
      // atob returns one character per byte, so re-read the bytes as UTF-8 (names can be Arabic, etc.)
      const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(payload, "base64").toString("utf8");
    }
    const data = JSON.parse(json);
    if (!data.userId || !data.role) return null;
    if (data.exp && data.exp * 1000 < Date.now()) return null; // expired
    return data;
  } catch {
    return null;
  }
}
