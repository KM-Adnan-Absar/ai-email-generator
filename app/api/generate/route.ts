import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";

export const runtime = "nodejs";

// Models to try in order (from your available list)
const AVAILABLE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-2.0-flash-001",
];

// Retry configuration
const MAX_RETRIES = 3;
const INITIAL_DELAY = 1000; // 1 second

async function callGeminiWithRetry(email: string, modelName: string, retryCount = 0): Promise<any> {
  try {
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

    // Check for rate limit or high demand errors
    if (data?.error) {
      const errorMessage = data.error.message || '';
      
      // Check if it's a rate limit or high demand error
      if (
        errorMessage.includes('high demand') ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('quota') ||
        errorMessage.includes('429') ||
        response.status === 429 ||
        response.status === 503
      ) {
        if (retryCount < MAX_RETRIES) {
          // Calculate delay with exponential backoff
          const delay = INITIAL_DELAY * Math.pow(2, retryCount);
          console.log(`⏳ Model ${modelName} busy, retrying in ${delay}ms... (Attempt ${retryCount + 1}/${MAX_RETRIES})`);
          
          await new Promise(resolve => setTimeout(resolve, delay));
          return callGeminiWithRetry(email, modelName, retryCount + 1);
        } else {
          // Max retries reached, throw error to try next model
          throw new Error(`Model ${modelName} busy after ${MAX_RETRIES} retries`);
        }
      }
      
      // Other errors (not rate limit)
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    if (retryCount < MAX_RETRIES && error instanceof Error && 
        (error.message.includes('busy') || error.message.includes('high demand'))) {
      // Retry with exponential backoff for network errors too
      const delay = INITIAL_DELAY * Math.pow(2, retryCount);
      await new Promise(resolve => setTimeout(resolve, delay));
      return callGeminiWithRetry(email, modelName, retryCount + 1);
    }
    throw error;
  }
}

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email content is required" },
        { status: 400 }
      );
    }

    let lastError = null;
    let reply = null;
    let usedModel = null;

    // Try each model in order
    for (const modelName of AVAILABLE_MODELS) {
      try {
        console.log(`🔄 Trying model: ${modelName}`);
        
        const data = await callGeminiWithRetry(email, modelName);

        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = data.candidates[0].content.parts[0].text;
          usedModel = modelName;
          console.log(`✅ Success with model: ${modelName}`);
          break;
        } else {
          console.log(`❌ Model ${modelName} returned no text`);
        }
      } catch (error: any) {
        lastError = error;
        console.log(`❌ Model ${modelName} failed:`, error.message);
        // Continue to next model
      }
    }

    if (!reply) {
      return NextResponse.json(
        { 
          error: `Unable to generate reply. All models are currently busy. Please try again in a few moments.`,
          details: lastError?.message
        },
        { status: 503 }
      );
    }

    // Save to MongoDB
    try {
      const { db } = await connectToDatabase();
      const collection = db.collection('emails');
      
      const emailData = {
        originalEmail: email,
        generatedReply: reply,
        modelUsed: usedModel || 'unknown',
        createdAt: new Date(),
      };

      const result = await collection.insertOne(emailData);
      console.log(`✅ Email saved to MongoDB with ID: ${result.insertedId}`);
      
      return NextResponse.json({ 
        reply,
        saved: true,
        id: result.insertedId,
        modelUsed: usedModel
      });
    } catch (dbError) {
      console.error('❌ Error saving to MongoDB:', dbError);
      return NextResponse.json({ 
        reply,
        saved: false,
        modelUsed: usedModel,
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