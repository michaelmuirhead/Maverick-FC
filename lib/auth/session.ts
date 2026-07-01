// Minimal single-user auth (GDD Sections 2, 3, 8).
// A passcode form sets a signed cookie; middleware verifies it on every
// request. Not a multi-user account system — just enough to gate the site
// and identify the save.

export const SESSION_COOKIE = "mfc_session";

/**
 * Derive the expected session token from the passcode + secret.
 * Uses Web Crypto so the same code runs in Node (server actions) and the
 * Edge runtime (middleware).
 */
export async function expectedToken(): Promise<string> {
  const passcode = process.env.PASSCODE ?? "";
  const secret = process.env.AUTH_SECRET ?? "";
  const data = new TextEncoder().encode(`${passcode}::${secret}::maverick-fc`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  return token === (await expectedToken());
}
