import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { EmailInput } from "@/models/Email";

export const runtime = "nodejs";

// Models available from your API key response
const AVAILABLE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-2.0-flash-001",
  "gemini-2.5-flash-lite",
];

export async function POST(req: Request) {
  try {
    const { email, userId } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email content is required" },
        { status: 400 }
      );
    }

    let lastError = null;
    let reply = null;
    let usedModel = null;

    // Try models in order until one works
    for (const modelName of AVAILABLE_MODELS) {
      try {
        console.log(`Trying model: ${modelName}`);
        
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `
You are a professional email assistant.

Write a short, polite, professional reply to this email:

${email}

Instructions:
- Be professional and courteous
- Be concise but comprehensive
- Address all key points from the original email
- Use appropriate salutation and closing
- Keep the tone warm yet professional

Reply:`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
              },
            }),
          }
        );

        const data = await response.json();

        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = data.candidates[0].content.parts[0].text;
          usedModel = modelName;
          console.log(`✅ Success with model: ${modelName}`);
          break;
        } else if (data?.error) {
          lastError = data.error;
          console.log(`❌ Model ${modelName} failed:`, data.error.message);
        }
      } catch (error) {
        lastError = error;
        console.log(`❌ Model ${modelName} threw error:`, error);
      }
    }

    if (!reply) {
      const errorMessage = lastError?.message || "All models failed";
      return NextResponse.json(
        { 
          error: `Unable to generate reply. Error: ${errorMessage}`,
        },
        { status: 500 }
      );
    }

    // Save to MongoDB
    try {
      const { db } = await connectToDatabase();
      const collection = db.collection('emails');
      
      const emailData: EmailInput = {
        originalEmail: email,
        generatedReply: reply,
        modelUsed: usedModel || 'unknown',
        createdAt: new Date(),
      };

      if (userId) {
        emailData.userId = userId;
      }

      const result = await collection.insertOne(emailData);
      
      console.log(`✅ Email saved to MongoDB with ID: ${result.insertedId}`);
      
      return NextResponse.json({ 
        reply,
        saved: true,
        id: result.insertedId
      });
    } catch (dbError) {
      console.error('❌ Error saving to MongoDB:', dbError);
      // Still return the reply even if saving fails
      return NextResponse.json({ 
        reply,
        saved: false,
        error: 'Failed to save to database'
      });
    }
  } catch (error: any) {
    console.error("ERROR:", error);

    return NextResponse.json(
      { error: `Server error: ${error.message}` },
      { status: 500 }
    );
  }
}