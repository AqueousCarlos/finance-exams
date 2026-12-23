import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, recordAdminAudit, requireAdminSession } from "@/lib/auth";

const patchSectionSchema = z.object({
  mainSectionId: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  nameZh: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().optional(),
  requiresLogin: z.boolean().optional(),
  accessUsername: z.string().trim().max(60).nullable().optional(),
  accessPassword: z.string().max(100).optional(),
  allowedCandidateIds: z.array(z.string()).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const { accessPassword, ...rest } = parsed.data;
    const data: Record<string, unknown> = { ...rest };
    if (accessPassword && accessPassword.trim()) {
      data.accessPasswordHash = await hashPassword(accessPassword.trim());
    }

    const updated = await prisma.section.update({
      where: { id },
      data,
      select: {
        id: true,
        mainSectionId: true,
        name: true,
        nameZh: true,
        slug: true,
        description: true,
        isActive: true,
        requiresLogin: true,
        accessUsername: true,
        allowedCandidateIds: true,
      },
    });

    await recordAdminAudit(admin.sub, "UPDATE_SECTION", updated.name);
    return NextResponse.json({ section: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to update sub-section" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const existing = await prisma.section.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }
    await prisma.section.delete({ where: { id } });
    await recordAdminAudit(admin.sub, "DELETE_SECTION", existing.name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to delete sub-section" },
      { status: 500 }
    );
  }
}
