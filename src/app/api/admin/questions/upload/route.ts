import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";
import { encryptField, encryptJson } from "@/lib/crypto";
import { parseQuestionsFromXlsx } from "@/lib/excel";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const formData = await req.formData();

    const sectionId = formData.get("sectionId");
    const file = formData.get("file");

    if (typeof sectionId !== "string" || !sectionId) {
      return NextResponse.json(
        { error: "Please select a section first." },
        { status: 400 }
      );
    }

    const section = await prisma.section.findUnique({
      where: { id: sectionId },
    });
    if (!section) {
      return NextResponse.json({ error: "Section not found." }, { status: 404 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload an .XLSX file." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith(".xlsx")) {
      return NextResponse.json(
        {
          error:
            "Invalid file format. Please make sure the file type is .XLSX (Not .XLS or CSV).",
        },
        { status: 400 }
      );
    }

    const buffer = await file.arrayBuffer();
    const { questions, errors } = await parseQuestionsFromXlsx(buffer);

    if (questions.length === 0) {
      return NextResponse.json(
        {
          error:
            errors[0] || "No valid questions found in the uploaded .XLSX file.",
          errors,
        },
        { status: 400 }
      );
    }

    const maxQidRecord = await prisma.question.aggregate({
      _max: { qid: true },
    });
    let nextQid = Math.max(120, (maxQidRecord._max.qid ?? 119) + 1);

    const created = await prisma.$transaction(async (tx) => {
      const inserted = [];
      for (const q of questions) {
        const qid = nextQid++;
        const record = await tx.question.create({
          data: {
            sectionId: section.id,
            qid,
            questionType: q.questionType,
            questionRaw: q.questionRaw,
            questionEn: q.questionEn,
            questionZh: q.questionZh,
            options: q.options as unknown as object,
            correctAnswerEnc: encryptJson(q.correctKeys),
            explanationEnc: encryptField(q.explanation),
            noOfAnswers: q.noOfAnswers,
            marks: q.marks,
            negativeMarksPct: q.negativeMarksPct,
            difficultyLevel: q.difficultyLevel,
            directionId: q.directionId,
            isTestMaker: q.isTestMaker,
            tags: q.tags,
            answerOption: q.answerOption,
          },
        });
        inserted.push(record);
      }
      return inserted;
    });

    await recordAdminAudit(
      admin.sub,
      "UPLOAD_QUESTIONS",
      section.name,
      `Uploaded ${created.length} questions from ${file.name}`
    );

    return NextResponse.json(
      {
        uploadedCount: created.length,
        errors,
        sectionName: section.name,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Upload questions error:", err);
    return NextResponse.json(
      { error: "Failed to process uploaded Excel workbook." },
      { status: 500 }
    );
  }
}
