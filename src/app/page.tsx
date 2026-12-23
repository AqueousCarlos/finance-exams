import { prisma } from "@/lib/prisma";
import PublicPortalClient from "@/components/public/PublicPortalClient";

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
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
                subSectionId: true,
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
            requiresLogin: true,
          },
        },
        _count: { select: { examQuestions: true } },
      },
    }),
  ]);

  const normalizedExams = publishedExams.map((e) => ({
    ...e,
    requiresLogin: Boolean(e.requiresLogin || e.subSection?.requiresLogin),
  }));

  return (
    <PublicPortalClient
      settings={settings}
      mainSections={mainSections}
      publishedExams={normalizedExams}
    />
  );
}
