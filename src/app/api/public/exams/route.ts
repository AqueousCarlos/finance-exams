import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const exams = await prisma.exam.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        brandName: true,
        durationMinutes: true,
        minPassPercentage: true,
        examMode: true,
        availabilityType: true,
        availableFrom: true,
        availableTo: true,
        displayResults: true,
        allowCandidateReview: true,
        _count: {
          select: { examQuestions: true },
        },
      },
    });

    return NextResponse.json({ exams });
  } catch (err) {
    console.error("Load public exams error:", err);
    return NextResponse.json(
      { error: "Failed to load public exams" },
      { status: 500 }
    );
  }
}
