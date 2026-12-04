import crypto from "node:crypto";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const ADMIN_COOKIE_NAME = "nss_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24; // 24 hours

function getSessionSecret(): Uint8Array {
  const raw =
    process.env.ADMIN_SESSION_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "nss-unit-635-dev-only-session-secret-change-in-prod"
      : "");

  if (!raw || raw.length < 16) {
    throw new Error(
      "ADMIN_SESSION_SECRET environment variable must be configured with at least 16 characters in production."
    );
  }
  return new TextEncoder().encode(raw);
}

export function getAdminCredentials(): { username: string; password: string; isDefaultFallback: boolean } {
  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;

  if (envUser && envPass) {
    return { username: envUser, password: envPass, isDefaultFallback: false };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD must be configured in production.");
  }

  return {
    username: envUser || "UNIT635",
    password: envPass || "635",
    isDefaultFallback: true,
  };
}

function timingSafeMatch(a: string, b: string): boolean {
  const aHash = crypto.createHash("sha256").update(a).digest();
  const bHash = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const creds = getAdminCredentials();
  const userOk = timingSafeMatch(username.trim(), creds.username);
  const passOk = timingSafeMatch(password, creds.password);
  return userOk && passOk;
}

export async function createAdminToken(username: string): Promise<string> {
  return new SignJWT({ role: "admin", sub: username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifyAdminToken(token: string | undefined | null): Promise<{ username: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
    });
    if (payload.role !== "admin" || typeof payload.sub !== "string") {
      return null;
    }
    return { username: payload.sub };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function requireAdminSession(): Promise<{ username: string }> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DURATION_SECONDS,
};
