import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const [settings, exam] = await Promise.all([
      prisma.siteSettings.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default" },
      }),
      prisma.exam.findUnique({
        where: { slug },
        select: {
          id: true,
          slug: true,
          name: true,
          brandName: true,
          status: true,
          durationMinutes: true,
          minPassPercentage: true,
          examMode: true,
          requiresLogin: true,
          subSection: {
            select: {
              name: true,
              requiresLogin: true,
            },
          },
          _count: { select: { examQuestions: true } },
        },
      }),
    ]);

    if (!exam || exam.status !== "PUBLISHED") {
      return NextResponse.json(
        {
          error:
            exam?.status === "ENDED"
              ? "This examination has been ended by the administrator."
              : "Exam is not available.",
          settings: {
            examHeaderTitle: settings.examHeaderTitle,
            examLogoDataUrl: settings.examLogoDataUrl,
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      settings: {
        examHeaderTitle: settings.examHeaderTitle,
        examLogoDataUrl: settings.examLogoDataUrl,
      },
      exam: {
        slug: exam.slug,
        name: exam.name,
        brandName: exam.brandName,
        durationMinutes: exam.durationMinutes,
        minPassPercentage: exam.minPassPercentage,
        examMode: exam.examMode,
        questionCount: exam._count.examQuestions,
        requiresLogin: Boolean(
          exam.requiresLogin || exam.subSection?.requiresLogin
        ),
        subSectionName: exam.subSection?.name || null,
      },
    });
  } catch (err) {
    console.error("Load exam info error:", err);
    return NextResponse.json(
      { error: "Failed to load exam info" },
      { status: 500 }
    );
  }
}
