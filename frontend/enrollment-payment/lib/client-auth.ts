"use client";
import { TOKEN_COOKIE } from "./config";
import { decodeToken } from "./token";

/** Reads the login token from the cookie (browser side). */
export function getToken(): string | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${TOKEN_COOKIE}=`));
  const token = match ? decodeURIComponent(match.split("=")[1]) : null;
  return decodeToken(token) ? token : null;
}

export function saveToken(token: string) {
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=86400; samesite=lax`;
}

export function clearToken() {
  document.cookie = `${TOKEN_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
