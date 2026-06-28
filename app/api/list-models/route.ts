import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    models: [
      { id: "gemini-2.5-flash", provider: "Google", label: "Gemini 2.5 Flash" },
    ],
  });
}
