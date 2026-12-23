import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";

const patchExamSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "ENDED", "ARCHIVED"]).optional(),
  name: z.string().trim().min(2).max(100).optional(),
  brandName: z.string().trim().min(1).max(80).optional(),
  subSectionId: z.string().nullable().optional(),
  requiresLogin: z.boolean().optional(),
  allowedCandidateIds: z.array(z.string()).optional(),
  durationMinutes: z.number().int().min(0).max(600).optional(),
  negativeMarksMode: z.enum(["DO_NOT_APPLY", "APPLY_PERCENTAGE"]).optional(),
  questionPickingMode: z
    .enum(["AUTO_PICK", "MANUAL_PICK", "ALL_IN_SECTION"])
    .optional(),
  autoPickCount: z.number().int().min(1).max(500).optional(),
  sectionIds: z.array(z.string()).optional(),
  allowEarlySubmit: z.boolean().optional(),
  availabilityType: z.enum(["ALWAYS", "SPECIFIC_TIME"]).optional(),
  availableFrom: z.string().nullable().optional(),
  availableTo: z.string().nullable().optional(),
  dailySlotEnabled: z.boolean().optional(),
  displayCountdown: z.boolean().optional(),
  assignTo: z.enum(["LINKS", "GROUPS", "SERIES"]).optional(),
  allowPartialMarks: z.boolean().optional(),
  showResultIn: z.enum(["PERCENTAGE", "MARKS"]).optional(),
  resultType: z.enum(["PASS_FAIL", "SCORE_ONLY"]).optional(),
  minPassPercentage: z.number().min(0).max(100).optional(),
  examMode: z.enum(["TEST", "PRACTICE"]).optional(),
  allowQuestionBack: z.boolean().optional(),
  allowSectionBack: z.boolean().optional(),
  disabilityAllowance: z.boolean().optional(),
  certificateEnabled: z.boolean().optional(),
  displayResults: z
    .enum(["DO_NOT_DISCLOSE", "SCORE_ONLY", "DETAILED_REPORT"])
    .optional(),
  displayAfterElapsed: z.boolean().optional(),
  allowCandidateReview: z.boolean().optional(),
  questionOrder: z
    .enum(["DO_NOT_SHUFFLE", "SHUFFLE_QUESTIONS", "SHUFFLE_BOTH"])
    .optional(),
  shuffleAcrossSections: z.boolean().optional(),
  textHighlighter: z.boolean().optional(),
  questionDisplay: z.enum(["ONE_PER_PAGE", "ALL_ON_PAGE"]).optional(),
  watermark: z.string().nullable().optional(),
  interfaceLanguage: z.string().optional(),
  mandatoryAllQuestions: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        examQuestions: {
          orderBy: { sortOrder: "asc" },
          include: {
            question: {
              select: {
                id: true,
                qid: true,
                sectionId: true,
                questionEn: true,
                questionZh: true,
                marks: true,
                difficultyLevel: true,
                section: { select: { name: true } },
              },
            },
          },
        },
        _count: { select: { attempts: true } },
      },
    });
    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }
    return NextResponse.json({ exam });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load exam" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const { sectionIds, availableFrom, availableTo, ...rest } = parsed.data;
    const updateData: Record<string, unknown> = { ...rest };
    if (availableFrom !== undefined) {
      updateData.availableFrom = availableFrom ? new Date(availableFrom) : null;
    }
    if (availableTo !== undefined) {
      updateData.availableTo = availableTo ? new Date(availableTo) : null;
    }
    if (sectionIds && sectionIds.length > 0 && rest.subSectionId === undefined) {
      updateData.subSectionId = sectionIds[0];
    }

    const updated = await prisma.$transaction(async (tx) => {
      const ex = await tx.exam.update({
        where: { id },
        data: updateData,
      });

      if (sectionIds !== undefined) {
        const pool = await tx.question.findMany({
          where: {
            isActive: true,
            ...(sectionIds.length > 0 ? { sectionId: { in: sectionIds } } : {}),
          },
          orderBy: [{ qid: "asc" }],
          select: { id: true },
        });
        const pickingMode = rest.questionPickingMode ?? ex.questionPickingMode;
        const count = rest.autoPickCount ?? ex.autoPickCount;
        const chosen =
          pickingMode === "ALL_IN_SECTION" ? pool : pool.slice(0, count);

        await tx.examQuestion.deleteMany({ where: { examId: id } });
        if (chosen.length > 0) {
          await tx.examQuestion.createMany({
            data: chosen.map((q, idx) => ({
              examId: id,
              questionId: q.id,
              sortOrder: idx + 1,
            })),
          });
        }
      }

      return ex;
    });

    const actionName =
      rest.status === "ENDED"
        ? "END_EXAM"
        : rest.status === "PUBLISHED"
        ? "REACTIVATE_EXAM"
        : "UPDATE_EXAM";

    await recordAdminAudit(
      admin.sub,
      actionName,
      updated.name,
      `Updated exam (${Object.keys(parsed.data).join(", ")})`
    );
    return NextResponse.json({ exam: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Update exam error:", err);
    return NextResponse.json(
      { error: "Failed to update exam" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;

    const existing = await prisma.exam.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    await prisma.exam.delete({ where: { id } });
    await recordAdminAudit(admin.sub, "DELETE_EXAM", existing.name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to delete exam" },
      { status: 500 }
    );
  }
}
