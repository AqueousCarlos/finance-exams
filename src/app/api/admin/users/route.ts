import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, recordAdminAudit, requireAdminSession } from "@/lib/auth";

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, ., _, -"),
  password: z.string().min(4).max(100),
  fullName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdminSession();
    const users = await prisma.candidateUser.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { attempts: true } },
      },
    });
    return NextResponse.json({ users });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load users" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user payload" },
        { status: 400 }
      );
    }

    const username = parsed.data.username.toLowerCase();
    const existing = await prisma.candidateUser.findUnique({
      where: { username },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Username already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.candidateUser.create({
      data: {
        username,
        passwordHash,
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        isActive: parsed.data.isActive,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { attempts: true } },
      },
    });

    await recordAdminAudit(admin.sub, "CREATE_CANDIDATE_USER", user.username);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to create candidate user" },
      { status: 500 }
    );
  }
}
