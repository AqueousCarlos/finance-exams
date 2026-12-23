import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession();

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "7d"; // 24h | 7d | 30d | all
    const mode = searchParams.get("mode") || "ALL"; // ALL | TEST | PRACTICE
    const access = searchParams.get("access") || "ALL"; // ALL | PUBLIC | USER
    const usernameFilter = searchParams.get("username")?.trim() || "";

    const now = new Date();
    let sinceDate: Date | null = null;
    if (range === "24h") {
      sinceDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (range === "7d") {
      sinceDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      sinceDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const attemptWhere: Record<string, unknown> = {
      ...(sinceDate ? { createdAt: { gte: sinceDate } } : {}),
      ...(mode === "TEST" || mode === "PRACTICE"
        ? { examModeSnapshot: mode }
        : {}),
      ...(access === "PUBLIC"
        ? { accessType: "openaccess" }
        : access === "USER"
        ? { accessType: "username" }
        : {}),
      ...(usernameFilter
        ? { candidateUsername: { equals: usernameFilter, mode: "insensitive" } }
        : {}),
    };

    const [
      mainSectionCount,
      sectionCount,
      questionCount,
      examCount,
      publishedExamCount,
      candidateUsers,
      attempts,
      auditLogs,
    ] = await Promise.all([
      prisma.mainSection.count(),
      prisma.section.count(),
      prisma.question.count(),
      prisma.exam.count(),
      prisma.exam.count({ where: { status: "PUBLISHED" } }),
      prisma.candidateUser.findMany({
        orderBy: { username: "asc" },
        select: { id: true, username: true, fullName: true, isActive: true },
      }),
      prisma.examAttempt.findMany({
        where: attemptWhere,
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          exam: { select: { name: true, slug: true, examMode: true } },
        },
      }),
      prisma.adminAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        include: {
          admin: { select: { name: true, email: true } },
        },
      }),
    ]);

    const submitted = attempts.filter((a) => a.status === "SUBMITTED");
    const passedCount = submitted.filter((a) => a.passed).length;
    const passRate =
      submitted.length > 0
        ? Math.round((passedCount / submitted.length) * 100)
        : 0;

    const publicAttemptCount = attempts.filter(
      (a) => a.accessType === "openaccess"
    ).length;
    const userAttemptCount = attempts.filter(
      (a) => a.accessType === "username"
    ).length;

    // Build time-series buckets for Dashboard Chart
    const bucketCount = range === "24h" ? 12 : range === "30d" ? 15 : 7;
    const spanMs =
      range === "24h"
        ? 24 * 60 * 60 * 1000
        : range === "30d"
        ? 30 * 24 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;
    const startMs = now.getTime() - spanMs;
    const stepMs = spanMs / bucketCount;

    const chartSeries = Array.from({ length: bucketCount }, (_, idx) => {
      const bStart = startMs + idx * stepMs;
      const bEnd = bStart + stepMs;
      const d = new Date(bEnd);
      const label =
        range === "24h"
          ? `${String(d.getHours()).padStart(2, "0")}:00`
          : `${d.getMonth() + 1}/${d.getDate()}`;

      let count = 0;
      let testCount = 0;
      let practiceCount = 0;
      for (const a of attempts) {
        const t = new Date(a.createdAt).getTime();
        if (t >= bStart && t <= bEnd) {
          count++;
          if (a.examModeSnapshot === "PRACTICE") practiceCount++;
          else testCount++;
        }
      }
      return { label, count, testCount, practiceCount };
    });

    return NextResponse.json({
      stats: {
        mainSectionCount,
        sectionCount,
        questionCount,
        examCount,
        publishedExamCount,
        candidateUserCount: candidateUsers.length,
        totalAttempts: attempts.length,
        publicAttemptCount,
        userAttemptCount,
        passRate,
      },
      chartSeries,
      candidateUsers,
      recentAttempts: attempts.slice(0, 30),
      auditLogs,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Admin overview error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview" },
      { status: 500 }
    );
  }
}
