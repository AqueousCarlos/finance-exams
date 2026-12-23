import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { generateSampleXlsxBuffer } from "@/lib/excel";

export async function GET() {
  try {
    await requireAdminSession();
    const buf = await generateSampleXlsxBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="Question-CVAP-Sample.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Failed to generate sample file" },
      { status: 500 }
    );
  }
}
