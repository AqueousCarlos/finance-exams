import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_COOKIE_NAME = "cvap_admin_session";

function getSecret(): Uint8Array | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

function getRequestIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

function isAllowlisted(req: NextRequest): boolean {
  const raw = process.env.ADMIN_IP_ALLOWLIST ?? "";
  const list = raw
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  if (list.length === 0) return true;
  return list.includes(getRequestIp(req));
}

async function hasValidAdminCookie(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const secret = getSecret();
  if (!token || !secret) return false;
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.sub === "string" && typeof payload.role === "string";
  } catch {
    return false;
  }
}

function applyAdminHeaders(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("X-Frame-Options", "DENY");
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next();
  }

  // Enforce optional IP allowlist before anything else
  if (!isAllowlisted(req)) {
    return applyAdminHeaders(
      NextResponse.json({ error: "Forbidden IP address" }, { status: 403 })
    );
  }

  // Publicly reachable admin auth endpoints
  if (
    pathname === "/admin/login" ||
    pathname === "/api/admin/auth/login" ||
    pathname === "/api/admin/auth/logout"
  ) {
    // If already logged in and visiting /admin/login, redirect to /admin
    if (pathname === "/admin/login" && (await hasValidAdminCookie(req))) {
      return applyAdminHeaders(
        NextResponse.redirect(new URL("/admin", req.url))
      );
    }
    return applyAdminHeaders(NextResponse.next());
  }

  const valid = await hasValidAdminCookie(req);
  if (!valid) {
    if (isAdminApi) {
      return applyAdminHeaders(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      );
    }
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return applyAdminHeaders(NextResponse.redirect(loginUrl));
  }

  return applyAdminHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
