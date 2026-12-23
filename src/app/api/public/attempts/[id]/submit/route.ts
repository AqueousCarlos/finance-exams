import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptJson } from "@/lib/crypto";
import type { StoredAnswerEntry } from "../answer/route";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const clientAnswers = body?.answers as
      | Record<string, StoredAnswerEntry>
      | undefined;

    const attempt = await prisma.examAttempt.findUnique({
      where: { id },
      include: { exam: true },
    });
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    if (attempt.status === "SUBMITTED") {
      return NextResponse.json({ attemptId: attempt.id, alreadySubmitted: true });
    }

    const mergedAnswers: Record<string, StoredAnswerEntry> = {
      ...((attempt.answersJson as unknown as Record<string, StoredAnswerEntry>) ??
        {}),
      ...(clientAnswers ?? {}),
    };

    const questionIds = (attempt.questionOrderIds as unknown as string[]) ?? [];
    const questions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
    });
    const qMap = new Map(questions.map((q) => [q.id, q]));

    let correctCount = 0;
    let partialCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let scoreMarks = 0;
    let maxMarks = 0;
    let negativeMarksDeducted = 0;

    for (const qId of questionIds) {
      const q = qMap.get(qId);
      if (!q) continue;
      maxMarks += q.marks;

      const entry = mergedAnswers[qId];
      const rawSelected = entry?.selectedKeys as unknown;
      const selected: string[] = Array.isArray(rawSelected)
        ? rawSelected.map(String)
        : typeof rawSelected === "string" && rawSelected
        ? [rawSelected]
        : [];
      if (entry) {
        mergedAnswers[qId] = { ...entry, selectedKeys: selected };
      }

      if (selected.length === 0 || entry?.dropped) {
        unansweredCount++;
        continue;
      }

      const correctKeys = decryptJson<string[]>(q.correctAnswerEnc);
      const selectedSorted = [...selected].sort().join(",");
      const correctSorted = [...correctKeys].sort().join(",");

      if (selectedSorted === correctSorted) {
        correctCount++;
        scoreMarks += q.marks;
      } else {
        // Check partial marks if enabled
        const overlap = selected.filter((k) => correctKeys.includes(k));
        if (
          attempt.exam.allowPartialMarks &&
          correctKeys.length > 1 &&
          overlap.length > 0 &&
          selected.every((k) => correctKeys.includes(k))
        ) {
          partialCount++;
          scoreMarks += (q.marks * overlap.length) / correctKeys.length;
        } else {
          incorrectCount++;
          if (
            attempt.exam.negativeMarksMode === "APPLY_PERCENTAGE" &&
            q.negativeMarksPct > 0
          ) {
            const deduction = (q.marks * q.negativeMarksPct) / 100;
            negativeMarksDeducted += deduction;
            scoreMarks -= deduction;
          }
        }
      }
    }

    const submittedAt = new Date();
    const rawElapsedSec = Math.max(
      1,
      Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000)
    );
    const timeTakenSec =
      attempt.exam.durationMinutes > 0
        ? Math.min(rawElapsedSec, attempt.exam.durationMinutes * 60)
        : rawElapsedSec;

    const boundedScore = Math.max(0, scoreMarks);
    const rawPct = maxMarks > 0 ? (boundedScore / maxMarks) * 100 : 0;
    const factor = Math.pow(10, attempt.exam.decimalPlaces);
    const percentage = Math.round(rawPct * factor) / factor;
    const passed = percentage >= attempt.exam.minPassPercentage;

    await prisma.examAttempt.update({
      where: { id },
      data: {
        answersJson: mergedAnswers as unknown as object,
        submittedAt,
        status: "SUBMITTED",
        totalQuestions: questionIds.length,
        correctCount,
        partialCount,
        incorrectCount,
        unansweredCount,
        scoreMarks: Math.round(boundedScore * 100) / 100,
        maxMarks: Math.round(maxMarks * 100) / 100,
        negativeMarksDeducted: Math.round(negativeMarksDeducted * 100) / 100,
        percentage,
        passed,
        timeTakenSec,
      },
    });

    return NextResponse.json({
      attemptId: attempt.id,
      status: "SUBMITTED",
    });
  } catch (err) {
    console.error("Submit exam error:", err);
    return NextResponse.json(
      { error: "Failed to submit exam" },
      { status: 500 }
    );
  }
}
