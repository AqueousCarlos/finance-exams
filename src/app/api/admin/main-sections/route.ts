import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";

const createMainSectionSchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameZh: z.string().trim().max(80).optional().nullable(),
  descriptionEn: z.string().trim().max(500).optional().nullable(),
  descriptionZh: z.string().trim().max(500).optional().nullable(),
  iconKey: z.string().trim().max(30).default("book"),
  colorHex: z.string().trim().max(20).default("#1b9aaa"),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `main-section-${Date.now()}`;
}

export async function GET() {
  try {
    await requireAdminSession();
    const mainSections = await prisma.mainSection.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        subSections: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          include: {
            _count: { select: { questions: true, exams: true } },
          },
        },
      },
    });
    return NextResponse.json({ mainSections });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to load main sections" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await req.json();
    const parsed = createMainSectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Main section name must be 2 to 80 characters." },
        { status: 400 }
      );
    }

    const slug = toSlug(parsed.data.name);
    const existing = await prisma.mainSection.findFirst({
      where: { OR: [{ name: parsed.data.name }, { slug }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A main section with this name already exists." },
        { status: 409 }
      );
    }

    const count = await prisma.mainSection.count();
    const mainSection = await prisma.mainSection.create({
      data: {
        name: parsed.data.name,
        nameZh: parsed.data.nameZh ?? null,
        slug,
        descriptionEn: parsed.data.descriptionEn ?? null,
        descriptionZh: parsed.data.descriptionZh ?? null,
        iconKey: parsed.data.iconKey,
        colorHex: parsed.data.colorHex,
        sortOrder: count + 1,
      },
    });

    await recordAdminAudit(admin.sub, "CREATE_MAIN_SECTION", mainSection.name);
    return NextResponse.json({ mainSection }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to create main section" },
      { status: 500 }
    );
  }
}
