import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAdminAudit, requireAdminSession } from "@/lib/auth";

const patchMainSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  nameZh: z.string().trim().max(80).optional().nullable(),
  descriptionEn: z.string().trim().max(500).optional().nullable(),
  descriptionZh: z.string().trim().max(500).optional().nullable(),
  iconKey: z.string().trim().max(30).optional(),
  colorHex: z.string().trim().max(20).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchMainSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const updated = await prisma.mainSection.update({
      where: { id },
      data: parsed.data,
    });
    await recordAdminAudit(admin.sub, "UPDATE_MAIN_SECTION", updated.name);
    return NextResponse.json({ mainSection: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to update main section" },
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
    const existing = await prisma.mainSection.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    await prisma.mainSection.delete({ where: { id } });
    await recordAdminAudit(admin.sub, "DELETE_MAIN_SECTION", existing.name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to delete main section" },
      { status: 500 }
    );
  }
}
