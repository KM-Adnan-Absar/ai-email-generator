import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { db } from "@/db/index";
import { emails } from "@/db/schema";

export const runtime = "nodejs";

const ai = new GoogleGenAI({});

const TONE_PROMPTS: Record<string, string> = {
  professional: "professional and formal",
  friendly: "warm, friendly and approachable",
  concise: "brief and to the point — no more than 3 sentences",
  apologetic: "empathetic and apologetic where appropriate",
};

export async function POST(req: Request) {
  try {
    const { email, tone = "professional" } = await req.json();

    if (!email?.trim()) {
      return NextResponse.json(
        { error: "Email content is required" },
        { status: 400 }
      );
    }

    const toneDescription = TONE_PROMPTS[tone] ?? TONE_PROMPTS.professional;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a professional email assistant. Write a ${toneDescription} reply to the following email. Use appropriate salutation and closing. Address all key points.

Original email:
${email}

Reply:`,
    });

    const reply = response.text;

    if (!reply) {
      return NextResponse.json(
        { error: "No reply was generated. Please try again." },
        { status: 500 }
      );
    }

    const [saved] = await db
      .insert(emails)
      .values({
        originalEmail: email,
        generatedReply: reply,
        modelUsed: "gemini-2.5-flash",
        tone,
      })
      .returning();

    return NextResponse.json({
      reply,
      id: saved.id,
      modelUsed: saved.modelUsed,
      tone: saved.tone,
    });
  } catch (error: any) {
    console.error("Generate error:", error);
    return NextResponse.json(
      { error: `Failed to generate reply: ${error.message}` },
      { status: 500 }
    );
  }
}
