import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, getAdminSession, recordAdminAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (session) {
    await recordAdminAudit(session.sub, "LOGOUT", session.email);
  }

  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
  return res;
}
