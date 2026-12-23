import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, recordAdminAudit, requireAdminSession } from "@/lib/auth";

const createSectionSchema = z.object({
  mainSectionId: z.string().optional().nullable(),
  name: z.string().trim().min(2).max(80),
  nameZh: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  requiresLogin: z.boolean().default(false),
  accessUsername: z.string().trim().max(60).optional().nullable(),
  accessPassword: z.string().max(100).optional().nullable(),
  allowedCandidateIds: z.array(z.string()).default([]),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `section-${Date.now()}`;
}

export async function GET() {
  try {
    await requireAdminSession();
    const sections = await prisma.section.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        mainSectionId: true,
        mainSection: { select: { id: true, name: true, nameZh: true } },
        name: true,
        nameZh: true,
        slug: true,
        description: true,
        sortOrder: true,
        isActive: true,
        requiresLogin: true,
        accessUsername: true,
        allowedCandidateIds: true,
        createdAt: true,
        _count: { select: { questions: true, exams: true } },
      },
    });
    return NextResponse.json({ sections });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to load sections" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await req.json();
    const parsed = createSectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Sub-section name must be 2 to 80 characters." },
        { status: 400 }
      );
    }

    const slug = toSlug(parsed.data.name);
    const existing = await prisma.section.findFirst({
      where: {
        OR: [{ name: parsed.data.name }, { slug }],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A sub-section with this name already exists." },
        { status: 409 }
      );
    }

    const accessPasswordHash =
      parsed.data.requiresLogin &&
      parsed.data.accessPassword &&
      parsed.data.accessPassword.trim()
        ? await hashPassword(parsed.data.accessPassword.trim())
        : null;

    const count = await prisma.section.count();
    const section = await prisma.section.create({
      data: {
        mainSectionId: parsed.data.mainSectionId || null,
        name: parsed.data.name,
        nameZh: parsed.data.nameZh ?? null,
        slug,
        description: parsed.data.description ?? null,
        sortOrder: count + 1,
        requiresLogin: parsed.data.requiresLogin,
        accessUsername: parsed.data.accessUsername?.trim() || null,
        accessPasswordHash,
        allowedCandidateIds: parsed.data.allowedCandidateIds,
      },
      select: {
        id: true,
        mainSectionId: true,
        mainSection: { select: { id: true, name: true, nameZh: true } },
        name: true,
        nameZh: true,
        slug: true,
        description: true,
        requiresLogin: true,
        accessUsername: true,
        allowedCandidateIds: true,
        _count: { select: { questions: true, exams: true } },
      },
    });

    await recordAdminAudit(admin.sub, "CREATE_SECTION", section.name);
    return NextResponse.json({ section }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to create section" },
      { status: 500 }
    );
  }
}
