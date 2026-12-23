import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { decryptField, decryptJson } from "@/lib/crypto";

const checkSchema = z.object({
  questionId: z.string().min(1),
  selectedKeys: z.array(z.string()).min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = checkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid check payload" }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id },
      include: { exam: { select: { examMode: true } } },
    });

    if (!attempt || attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Attempt not active" }, { status: 404 });
    }

    if (attempt.exam.examMode !== "PRACTICE") {
      return NextResponse.json(
        { error: "Immediate answer check is only available in Practice Mode." },
        { status: 403 }
      );
    }

    const qIds = (attempt.questionOrderIds as unknown as string[]) ?? [];
    if (!qIds.includes(parsed.data.questionId)) {
      return NextResponse.json({ error: "Question not in attempt" }, { status: 404 });
    }

    const question = await prisma.question.findUnique({
      where: { id: parsed.data.questionId },
      select: { correctAnswerEnc: true, explanationEnc: true },
    });
    if (!question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const correctKeys = decryptJson<string[]>(question.correctAnswerEnc);
    const explanation = decryptField(question.explanationEnc);

    const selectedSorted = [...parsed.data.selectedKeys].sort().join(",");
    const correctSorted = [...correctKeys].sort().join(",");

    return NextResponse.json({
      isCorrect: selectedSorted === correctSorted,
      correctKeys,
      explanation,
    });
  } catch (err) {
    console.error("Practice check error:", err);
    return NextResponse.json(
      { error: "Failed to verify answer" },
      { status: 500 }
    );
  }
}
