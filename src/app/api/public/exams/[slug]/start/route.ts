import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import type { QuestionOptionItem } from "@/lib/excel";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function checkAvailability(exam: {
  availabilityType: string;
  availableFrom: Date | null;
  availableTo: Date | null;
}): { ok: boolean; reason?: string } {
  if (exam.availabilityType !== "SPECIFIC_TIME") return { ok: true };
  const now = new Date();
  if (exam.availableFrom && now < exam.availableFrom) {
    return {
      ok: false,
      reason: `Exam opens at ${exam.availableFrom.toLocaleString()}.`,
    };
  }
  if (exam.availableTo && now > exam.availableTo) {
    return {
      ok: false,
      reason: `Exam closed at ${exam.availableTo.toLocaleString()}.`,
    };
  }
  return { ok: true };
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await req.json().catch(() => ({}));
    const candidateName =
      typeof body?.candidateName === "string" ? body.candidateName.trim() : "";

    if (!candidateName) {
      return NextResponse.json(
        { error: "Candidate Name is required." },
        { status: 400 }
      );
    }

    const candidateEmail =
      typeof body?.candidateEmail === "string" && body.candidateEmail.trim()
        ? body.candidateEmail.trim().slice(0, 120)
        : null;
    const usernameInput =
      typeof body?.username === "string"
        ? body.username.trim().toLowerCase()
        : "";
    const passwordInput =
      typeof body?.password === "string" ? body.password : "";

    const [settings, exam] = await Promise.all([
      prisma.siteSettings.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default" },
      }),
      prisma.exam.findUnique({
        where: { slug },
        include: {
          subSection: true,
          examQuestions: {
            orderBy: { sortOrder: "asc" },
            include: {
              question: {
                include: {
                  section: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    if (!exam || exam.status !== "PUBLISHED") {
      return NextResponse.json(
        {
          error:
            exam?.status === "ENDED"
              ? "This examination has ended and can no longer be accessed."
              : "Exam is not available.",
        },
        { status: 404 }
      );
    }

    const avail = checkAvailability(exam);
    if (!avail.ok) {
      return NextResponse.json({ error: avail.reason }, { status: 403 });
    }

    // Enforce Login Requirement (Exam-level or SubSection-level)
    const needsLogin = Boolean(
      exam.requiresLogin || exam.subSection?.requiresLogin
    );
    let verifiedCandidateUserId: string | null = null;
    let verifiedUsername: string | null = null;

    if (needsLogin) {
      if (!usernameInput || !passwordInput) {
        return NextResponse.json(
          { error: "Username and password are required for this exam." },
          { status: 401 }
        );
      }

      let authenticated = false;

      // 1) Check sub-section specific credentials if configured
      if (
        exam.subSection?.requiresLogin &&
        exam.subSection.accessUsername &&
        exam.subSection.accessPasswordHash &&
        exam.subSection.accessUsername.toLowerCase() === usernameInput
      ) {
        const matchSub = await verifyPassword(
          passwordInput,
          exam.subSection.accessPasswordHash
        );
        if (matchSub) {
          authenticated = true;
          verifiedUsername = exam.subSection.accessUsername;
        }
      }

      // 2) Check CandidateUser table
      if (!authenticated) {
        const cand = await prisma.candidateUser.findUnique({
          where: { username: usernameInput },
        });
        if (cand && cand.isActive) {
          const matchUser = await verifyPassword(
            passwordInput,
            cand.passwordHash
          );
          if (matchUser) {
            // Verify allowlists if configured on exam or subSection
            const examAllowed = exam.allowedCandidateIds ?? [];
            const subAllowed = exam.subSection?.allowedCandidateIds ?? [];
            const allowedByExam =
              !exam.requiresLogin ||
              examAllowed.length === 0 ||
              examAllowed.includes(cand.id);
            const allowedBySub =
              !exam.subSection?.requiresLogin ||
              subAllowed.length === 0 ||
              subAllowed.includes(cand.id);

            if (allowedByExam && allowedBySub) {
              authenticated = true;
              verifiedCandidateUserId = cand.id;
              verifiedUsername = cand.username;
              await prisma.candidateUser.update({
                where: { id: cand.id },
                data: { lastLoginAt: new Date() },
              });
            }
          }
        }
      }

      if (!authenticated) {
        return NextResponse.json(
          {
            error:
              "Invalid username/password or your account is not authorized for this exam.",
          },
          { status: 401 }
        );
      }
    }

    let orderedQuestions = exam.examQuestions
      .map((eq) => eq.question)
      .filter((q) => q.isActive);

    if (orderedQuestions.length === 0) {
      return NextResponse.json(
        { error: "This exam currently has no active questions." },
        { status: 400 }
      );
    }

    if (
      exam.questionOrder === "SHUFFLE_QUESTIONS" ||
      exam.questionOrder === "SHUFFLE_BOTH"
    ) {
      orderedQuestions = shuffleArray(orderedQuestions);
    }

    const optionOrderMap: Record<string, string[]> = {};
    const sanitizedQuestions = orderedQuestions.map((q) => {
      const rawOptions = (q.options as unknown as QuestionOptionItem[]) ?? [];
      const finalOptions =
        exam.questionOrder === "SHUFFLE_BOTH"
          ? shuffleArray(rawOptions)
          : rawOptions;
      optionOrderMap[q.id] = finalOptions.map((o) => o.key);

      return {
        id: q.id,
        qid: q.qid,
        sectionName: q.section.name,
        questionType: q.questionType,
        questionRaw: q.questionRaw,
        questionEn: q.questionEn,
        questionZh: q.questionZh,
        marks: q.marks,
        difficultyLevel: q.difficultyLevel,
        options: finalOptions.map((opt, idx) => ({
          displayLabel: ["A", "B", "C", "D", "E", "F", "G", "H"][idx] ?? opt.key,
          optionKey: opt.key,
          raw: opt.raw,
          en: opt.en,
          zh: opt.zh,
        })),
      };
    });

    const isUnlimited = exam.durationMinutes === 0;
    const startedAt = new Date();
    const expiresAt = isUnlimited
      ? new Date(startedAt.getTime() + 30 * 24 * 60 * 60 * 1000)
      : new Date(startedAt.getTime() + exam.durationMinutes * 60 * 1000);

    const attempt = await prisma.examAttempt.create({
      data: {
        examId: exam.id,
        candidateUserId: verifiedCandidateUserId,
        candidateUsername: verifiedUsername,
        candidateName: candidateName.slice(0, 80),
        candidateEmail,
        accessType: needsLogin ? "username" : "openaccess",
        examModeSnapshot: exam.examMode,
        questionOrderIds: orderedQuestions.map((q) => q.id),
        optionOrderMap,
        answersJson: {},
        startedAt,
        expiresAt,
        totalQuestions: orderedQuestions.length,
      },
    });

    return NextResponse.json({
      settings: {
        examHeaderTitle: settings.examHeaderTitle,
        examLogoDataUrl: settings.examLogoDataUrl,
      },
      attempt: {
        id: attempt.id,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        status: attempt.status,
        candidateName: attempt.candidateName,
      },
      exam: {
        id: exam.id,
        slug: exam.slug,
        name: exam.name,
        brandName: exam.brandName,
        examMode: exam.examMode,
        durationMinutes: exam.durationMinutes,
        isUnlimited,
        displayCountdown: isUnlimited ? false : exam.displayCountdown,
        allowEarlySubmit: exam.allowEarlySubmit,
        allowQuestionBack: exam.allowQuestionBack,
        textHighlighter: exam.textHighlighter,
        questionDisplay: exam.questionDisplay,
        mandatoryAllQuestions: exam.mandatoryAllQuestions,
        watermark: exam.watermark,
      },
      questions: sanitizedQuestions,
    });
  } catch (err) {
    console.error("Start exam error:", err);
    return NextResponse.json(
      { error: "Failed to start exam attempt." },
      { status: 500 }
    );
  }
}
