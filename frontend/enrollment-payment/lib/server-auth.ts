import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "./config";
import { decodeToken } from "./token";

/** Reads the login token from the cookie (server side, for SSR pages). */
export async function getServerToken() {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  return { token, user: decodeToken(token) };
}
