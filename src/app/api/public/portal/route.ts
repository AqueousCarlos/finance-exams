import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, mainSections, publishedExams] = await Promise.all([
      prisma.siteSettings.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default" },
      }),
      prisma.mainSection.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          subSections: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              name: true,
              nameZh: true,
              slug: true,
              description: true,
              requiresLogin: true,
              _count: { select: { questions: true } },
              exams: {
                where: { status: "PUBLISHED" },
                orderBy: [{ createdAt: "desc" }],
                select: {
                  id: true,
                  slug: true,
                  name: true,
                  brandName: true,
                  durationMinutes: true,
                  minPassPercentage: true,
                  examMode: true,
                  requiresLogin: true,
                  _count: { select: { examQuestions: true } },
                },
              },
            },
          },
        },
      }),
      prisma.exam.findMany({
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          brandName: true,
          subSectionId: true,
          durationMinutes: true,
          minPassPercentage: true,
          examMode: true,
          requiresLogin: true,
          subSection: {
            select: {
              id: true,
              name: true,
              nameZh: true,
              requiresLogin: true,
              mainSectionId: true,
            },
          },
          _count: { select: { examQuestions: true } },
        },
      }),
    ]);

    return NextResponse.json({ settings, mainSections, publishedExams });
  } catch (err) {
    console.error("Load public portal error:", err);
    return NextResponse.json(
      { error: "Failed to load portal data" },
      { status: 500 }
    );
  }
}
