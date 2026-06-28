import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db/index";
import { emails } from "@/db/schema";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "10"), 50);

    const results = await db
      .select()
      .from(emails)
      .orderBy(desc(emails.createdAt))
      .limit(limit);

    return NextResponse.json({ emails: results });
  } catch (error: any) {
    console.error("List emails error:", error);
    return NextResponse.json(
      { error: "Failed to load email history" },
      { status: 500 }
    );
  }
}
