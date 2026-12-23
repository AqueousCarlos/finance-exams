import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";

const examPayloadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  brandName: z.string().trim().min(1).max(80).default("MINGNAV GROUP"),
  status: z.enum(["DRAFT", "PUBLISHED", "ENDED", "ARCHIVED"]).default("PUBLISHED"),
  subSectionId: z.string().nullable().optional(),
  requiresLogin: z.boolean().default(false),
  allowedCandidateIds: z.array(z.string()).default([]),
  durationMinutes: z.number().int().min(0).max(600).default(15), // 0 = Unlimited
  negativeMarksMode: z
    .enum(["DO_NOT_APPLY", "APPLY_PERCENTAGE"])
    .default("DO_NOT_APPLY"),
  questionPickingMode: z
    .enum(["AUTO_PICK", "MANUAL_PICK", "ALL_IN_SECTION"])
    .default("AUTO_PICK"),
  autoPickCount: z.number().int().min(1).max(500).default(10),
  sectionIds: z.array(z.string()).optional(),
  questionIds: z.array(z.string()).optional(),
  allowEarlySubmit: z.boolean().default(true),
  availabilityType: z.enum(["ALWAYS", "SPECIFIC_TIME"]).default("ALWAYS"),
  availableFrom: z.string().nullable().optional(),
  availableTo: z.string().nullable().optional(),
  dailySlotEnabled: z.boolean().default(false),
  dailySlotStart: z.string().nullable().optional(),
  dailySlotEnd: z.string().nullable().optional(),
  displayCountdown: z.boolean().default(true),
  assignTo: z.enum(["LINKS", "GROUPS", "SERIES"]).default("LINKS"),
  allowPartialMarks: z.boolean().default(false),
  showResultIn: z.enum(["PERCENTAGE", "MARKS"]).default("PERCENTAGE"),
  decimalPlaces: z.number().int().min(0).max(2).default(0),
  resultType: z.enum(["PASS_FAIL", "SCORE_ONLY"]).default("PASS_FAIL"),
  minPassPercentage: z.number().min(0).max(100).default(80),
  passFeedback: z.string().nullable().optional(),
  failFeedback: z.string().nullable().optional(),
  examMode: z.enum(["TEST", "PRACTICE"]).default("TEST"),
  allowQuestionBack: z.boolean().default(true),
  allowSectionBack: z.boolean().default(true),
  disabilityAllowance: z.boolean().default(false),
  certificateEnabled: z.boolean().default(false),
  displayResults: z
    .enum(["DO_NOT_DISCLOSE", "SCORE_ONLY", "DETAILED_REPORT"])
    .default("DETAILED_REPORT"),
  displayAfterElapsed: z.boolean().default(false),
  allowCandidateReview: z.boolean().default(true),
  questionOrder: z
    .enum(["DO_NOT_SHUFFLE", "SHUFFLE_QUESTIONS", "SHUFFLE_BOTH"])
    .default("DO_NOT_SHUFFLE"),
  shuffleAcrossSections: z.boolean().default(false),
  textHighlighter: z.boolean().default(true),
  questionDisplay: z
    .enum(["ONE_PER_PAGE", "ALL_ON_PAGE"])
    .default("ONE_PER_PAGE"),
  screenType: z.string().default("Default"),
  watermark: z.string().nullable().optional(),
  interfaceLanguage: z.string().default("en"),
  mandatoryAllQuestions: z.boolean().default(false),
});

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "cvap-exam"}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function GET() {
  try {
    await requireAdminSession();
    const exams = await prisma.exam.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        subSection: {
          select: { id: true, name: true, mainSection: { select: { name: true } } },
        },
        _count: {
          select: { examQuestions: true, attempts: true },
        },
      },
    });
    return NextResponse.json({ exams });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load exams" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await req.json();
    const parsed = examPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid exam configuration" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let selectedQuestionIds: string[] = [];

    if (d.questionPickingMode === "MANUAL_PICK" && d.questionIds?.length) {
      selectedQuestionIds = d.questionIds;
    } else {
      const pool = await prisma.question.findMany({
        where: {
          isActive: true,
          ...(d.sectionIds && d.sectionIds.length > 0
            ? { sectionId: { in: d.sectionIds } }
            : {}),
        },
        orderBy: [{ qid: "asc" }],
        select: { id: true },
      });

      if (d.questionPickingMode === "ALL_IN_SECTION") {
        selectedQuestionIds = pool.map((q) => q.id);
      } else {
        selectedQuestionIds = pool.slice(0, d.autoPickCount).map((q) => q.id);
      }
    }

    const primarySubSectionId =
      d.subSectionId ||
      (d.sectionIds && d.sectionIds.length > 0 ? d.sectionIds[0] : null);

    const exam = await prisma.$transaction(async (tx) => {
      const created = await tx.exam.create({
        data: {
          slug: slugify(d.name),
          name: d.name,
          brandName: d.brandName,
          status: d.status,
          subSectionId: primarySubSectionId,
          requiresLogin: d.requiresLogin,
          allowedCandidateIds: d.allowedCandidateIds,
          durationMinutes: d.durationMinutes,
          negativeMarksMode: d.negativeMarksMode,
          questionPickingMode: d.questionPickingMode,
          autoPickCount: d.autoPickCount,
          allowEarlySubmit: d.allowEarlySubmit,
          availabilityType: d.availabilityType,
          availableFrom: d.availableFrom ? new Date(d.availableFrom) : null,
          availableTo: d.availableTo ? new Date(d.availableTo) : null,
          dailySlotEnabled: d.dailySlotEnabled,
          dailySlotStart: d.dailySlotStart ?? null,
          dailySlotEnd: d.dailySlotEnd ?? null,
          displayCountdown: d.displayCountdown,
          assignTo: d.assignTo,
          allowPartialMarks: d.allowPartialMarks,
          showResultIn: d.showResultIn,
          decimalPlaces: d.decimalPlaces,
          resultType: d.resultType,
          minPassPercentage: d.minPassPercentage,
          passFeedback: d.passFeedback ?? null,
          failFeedback: d.failFeedback ?? null,
          examMode: d.examMode,
          allowQuestionBack: d.allowQuestionBack,
          allowSectionBack: d.allowSectionBack,
          disabilityAllowance: d.disabilityAllowance,
          certificateEnabled: d.certificateEnabled,
          displayResults: d.displayResults,
          displayAfterElapsed: d.displayAfterElapsed,
          allowCandidateReview: d.allowCandidateReview,
          questionOrder: d.questionOrder,
          shuffleAcrossSections: d.shuffleAcrossSections,
          textHighlighter: d.textHighlighter,
          questionDisplay: d.questionDisplay,
          screenType: d.screenType,
          watermark: d.watermark ?? null,
          interfaceLanguage: d.interfaceLanguage,
          mandatoryAllQuestions: d.mandatoryAllQuestions,
        },
      });

      if (selectedQuestionIds.length > 0) {
        await tx.examQuestion.createMany({
          data: selectedQuestionIds.map((questionId, idx) => ({
            examId: created.id,
            questionId,
            sortOrder: idx + 1,
          })),
        });
      }

      return created;
    });

    await recordAdminAudit(
      admin.sub,
      "CREATE_EXAM",
      exam.name,
      `Created exam (${exam.examMode}, ${exam.durationMinutes === 0 ? "Unlimited" : `${exam.durationMinutes}m`}) with ${selectedQuestionIds.length} questions`
    );

    return NextResponse.json({ exam }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Create exam error:", err);
    return NextResponse.json(
      { error: "Failed to create exam" },
      { status: 500 }
    );
  }
}
