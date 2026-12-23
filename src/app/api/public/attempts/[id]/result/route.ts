import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptField, decryptJson } from "@/lib/crypto";
import type { QuestionOptionItem } from "@/lib/excel";
import type { StoredAnswerEntry } from "../answer/route";

const DIFFICULTY_LABEL: Record<number, string> = {
  1: "Easy",
  2: "Avg",
  3: "Hard",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const attempt = await prisma.examAttempt.findUnique({
      where: { id },
      include: { exam: true },
    });

    if (!attempt || attempt.status !== "SUBMITTED") {
      return NextResponse.json(
        { error: "Submitted exam result not found." },
        { status: 404 }
      );
    }

    const exam = attempt.exam;
    if (exam.displayResults === "DO_NOT_DISCLOSE") {
      return NextResponse.json({
        discloseMode: "DO_NOT_DISCLOSE",
        examName: exam.name,
        brandName: exam.brandName,
        submittedAt: attempt.submittedAt,
        rating: attempt.rating,
      });
    }

    const baseSummary = {
      discloseMode: exam.displayResults,
      allowCandidateReview: exam.allowCandidateReview,
      attemptId: attempt.id,
      examSlug: exam.slug,
      examName: exam.name,
      brandName: exam.brandName,
      durationMinutes: exam.durationMinutes,
      accessType: attempt.accessType,
      candidateName: attempt.candidateName,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      timeTakenSec: attempt.timeTakenSec,
      totalQuestions: attempt.totalQuestions,
      correctCount: attempt.correctCount,
      partialCount: attempt.partialCount,
      incorrectCount: attempt.incorrectCount,
      unansweredCount: attempt.unansweredCount,
      scoreMarks: attempt.scoreMarks,
      maxMarks: attempt.maxMarks,
      negativeMarksDeducted: attempt.negativeMarksDeducted,
      percentage: attempt.percentage,
      minPassPercentage: exam.minPassPercentage,
      passed: attempt.passed,
      resultType: exam.resultType,
      passFeedback: exam.passFeedback,
      failFeedback: exam.failFeedback,
      rating: attempt.rating,
    };

    if (exam.displayResults === "SCORE_ONLY") {
      return NextResponse.json({ summary: baseSummary, items: [] });
    }

    // DETAILED_REPORT: load per-question breakdown; decrypt answers & explanation ONLY if allowCandidateReview is enabled
    const questionIds = (attempt.questionOrderIds as unknown as string[]) ?? [];
    const optionOrderMap =
      (attempt.optionOrderMap as unknown as Record<string, string[]>) ?? {};
    const answers =
      (attempt.answersJson as unknown as Record<string, StoredAnswerEntry>) ?? {};

    const questions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
      include: { section: { select: { name: true } } },
    });
    const qMap = new Map(questions.map((q) => [q.id, q]));

    const items = questionIds
      .map((qId, idx) => {
        const q = qMap.get(qId);
        if (!q) return null;

        const entry = answers[qId];
        const rawSel = entry?.selectedKeys as unknown;
        const selectedKeys: string[] = Array.isArray(rawSel)
          ? rawSel.map(String)
          : typeof rawSel === "string" && rawSel
          ? [rawSel]
          : [];
        const correctKeys = decryptJson<string[]>(q.correctAnswerEnc);
        const isUnanswered = selectedKeys.length === 0 || Boolean(entry?.dropped);
        const isCorrect =
          !isUnanswered &&
          [...selectedKeys].sort().join(",") === [...correctKeys].sort().join(",");

        let status: "CORRECT" | "PARTIAL" | "INCORRECT" | "UNANSWERED" =
          "INCORRECT";
        let earnedMarks = 0;

        if (isUnanswered) {
          status = "UNANSWERED";
        } else if (isCorrect) {
          status = "CORRECT";
          earnedMarks = q.marks;
        } else if (
          exam.allowPartialMarks &&
          correctKeys.length > 1 &&
          selectedKeys.every((k) => correctKeys.includes(k)) &&
          selectedKeys.length > 0
        ) {
          status = "PARTIAL";
          earnedMarks =
            Math.round(
              ((q.marks * selectedKeys.length) / correctKeys.length) * 100
            ) / 100;
        }

        const rawOptions = (q.options as unknown as QuestionOptionItem[]) ?? [];
        const orderKeys = optionOrderMap[q.id] ?? rawOptions.map((o) => o.key);
        const orderedOptions = orderKeys
          .map((k) => rawOptions.find((o) => o.key === k))
          .filter((o): o is QuestionOptionItem => Boolean(o));

        return {
          number: idx + 1,
          questionId: q.id,
          qid: q.qid,
          sectionName: q.section.name,
          difficulty: DIFFICULTY_LABEL[q.difficultyLevel] ?? "Avg",
          marksEarned: earnedMarks,
          maxMarks: q.marks,
          timeSpentSec: entry?.timeSpentSec ?? 0,
          flagged: Boolean(entry?.flagged),
          status,
          ...(exam.allowCandidateReview
            ? {
                questionRaw: q.questionRaw,
                questionEn: q.questionEn,
                questionZh: q.questionZh,
                options: orderedOptions.map((opt, optIdx) => ({
                  displayLabel:
                    ["A", "B", "C", "D", "E", "F", "G", "H"][optIdx] ?? opt.key,
                  optionKey: opt.key,
                  raw: opt.raw,
                  en: opt.en,
                  zh: opt.zh,
                })),
                selectedKeys,
                correctKeys,
                explanation: decryptField(q.explanationEnc),
              }
            : {}),
        };
      })
      .filter(Boolean);

    return NextResponse.json({ summary: baseSummary, items });
  } catch (err) {
    console.error("Load result error:", err);
    return NextResponse.json(
      { error: "Failed to load exam result" },
      { status: 500 }
    );
  }
}
