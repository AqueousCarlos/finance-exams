import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";

const settingsSchema = z.object({
  portalTitleEn: z.string().trim().min(1).max(120),
  portalTitleZh: z.string().trim().min(1).max(120),
  portalSubtitleEn: z.string().trim().min(1).max(200),
  portalSubtitleZh: z.string().trim().min(1).max(200),
  logoDataUrl: z.string().max(1_500_000).nullable().optional(),
  heroBadgeEn: z.string().trim().min(1).max(120),
  heroBadgeZh: z.string().trim().min(1).max(120),
  heroTitleEn: z.string().trim().min(1).max(200),
  heroTitleZh: z.string().trim().min(1).max(200),
  heroDescEn: z.string().trim().min(1).max(600),
  heroDescZh: z.string().trim().min(1).max(600),
  examHeaderTitle: z.string().trim().min(1).max(80),
  examLogoDataUrl: z.string().max(1_500_000).nullable().optional(),
});

export async function GET() {
  try {
    await requireAdminSession();
    const settings = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to load site settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid site settings" },
        { status: 400 }
      );
    }

    const settings = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    await recordAdminAudit(
      admin.sub,
      "UPDATE_SITE_SETTINGS",
      "Portal branding & text"
    );
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to update site settings" },
      { status: 500 }
    );
  }
}
