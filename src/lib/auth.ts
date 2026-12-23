import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";

export const ADMIN_COOKIE_NAME = "cvap_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export interface AdminSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

function getSessionSecret(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be configured (>= 32 chars).");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signAdminSession(
  payload: AdminSessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifyAdminSessionToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : payload.email,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifyAdminSessionToken(token);
  if (!session) return null;

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, isActive: true, role: true, email: true, name: true },
  });

  if (!admin || !admin.isActive) return null;
  return {
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  };
}

export async function requireAdminSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return session;
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip") ?? "127.0.0.1";
}

export function isIpAllowed(clientIp: string, userAllowlist?: string[]): boolean {
  const envAllow = (process.env.ADMIN_IP_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const combined = [...envAllow, ...(userAllowlist ?? [])].filter(Boolean);
  if (combined.length === 0) return true;
  return combined.includes(clientIp);
}

export async function recordAdminAudit(
  adminId: string,
  action: string,
  target?: string,
  detail?: string
): Promise<void> {
  const ipAddress = await getClientIp();
  await prisma.adminAuditLog.create({
    data: {
      adminId,
      action,
      target: target ?? null,
      detail: detail ?? null,
      ipAddress,
    },
  });
}
