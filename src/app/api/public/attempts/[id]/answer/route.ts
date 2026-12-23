import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const answerPatchSchema = z.object({
  questionId: z.string().min(1),
  selectedKeys: z.array(z.string()).default([]),
  flagged: z.boolean().default(false),
  dropped: z.boolean().default(false),
  timeSpentSec: z.number().min(0).max(86400).default(0),
});

export interface StoredAnswerEntry {
  selectedKeys: string[];
  flagged: boolean;
  dropped: boolean;
  timeSpentSec: number;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = answerPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid answer payload" }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({ where: { id } });
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Attempt is already submitted." },
        { status: 409 }
      );
    }

    const answers =
      (attempt.answersJson as unknown as Record<string, StoredAnswerEntry>) ?? {};
    answers[parsed.data.questionId] = {
      selectedKeys: parsed.data.selectedKeys,
      flagged: parsed.data.flagged,
      dropped: parsed.data.dropped,
      timeSpentSec: Math.round(parsed.data.timeSpentSec),
    };

    await prisma.examAttempt.update({
      where: { id },
      data: {
        answersJson: answers as unknown as object,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Save answer error:", err);
    return NextResponse.json(
      { error: "Failed to save answer" },
      { status: 500 }
    );
  }
}
