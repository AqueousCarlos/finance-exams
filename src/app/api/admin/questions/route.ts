import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { decryptField, decryptJson } from "@/lib/crypto";

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const sectionId = searchParams.get("sectionId");
    const search = searchParams.get("q")?.trim();

    const rows = await prisma.question.findMany({
      where: {
        ...(sectionId ? { sectionId } : {}),
        ...(search
          ? {
              OR: [
                { questionRaw: { contains: search, mode: "insensitive" } },
                { tags: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        section: { select: { id: true, name: true } },
      },
      orderBy: [{ qid: "asc" }],
    });

    const questions = rows.map((row) => ({
      id: row.id,
      qid: row.qid,
      sectionId: row.sectionId,
      sectionName: row.section.name,
      questionType: row.questionType,
      questionEn: row.questionEn,
      questionZh: row.questionZh,
      questionRaw: row.questionRaw,
      options: row.options,
      correctKeys: decryptJson<string[]>(row.correctAnswerEnc),
      explanation: decryptField(row.explanationEnc),
      marks: row.marks,
      negativeMarksPct: row.negativeMarksPct,
      difficultyLevel: row.difficultyLevel,
      tags: row.tags,
      isActive: row.isActive,
      encryptedAtRest: true,
      createdAt: row.createdAt,
    }));

    return NextResponse.json({ questions });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to load questions" },
      { status: 500 }
    );
  }
}
