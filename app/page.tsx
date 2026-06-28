"use client";

import { useState } from "react";

export default function Home() {
  const [email, setEmail] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  const generateReply = async () => {
    setLoading(true);

    const res = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();

    setReply(data.reply);
    setLoading(false);
  };

  const copyReply = () => {
    navigator.clipboard.writeText(reply);
    alert("Copied!");
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-3xl w-full space-y-4">
        <h1 className="text-4xl font-bold">
          AI Email Reply Generator
        </h1>

        <textarea
          rows={8}
          className="w-full border p-3 rounded"
          placeholder="Paste email here..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button
          onClick={generateReply}
          className="bg-black text-white px-5 py-2 rounded"
        >
          {loading ? "Generating..." : "Generate Reply"}
        </button>

        {reply && (
          <div className="border p-4 rounded">
            <h2 className="font-bold mb-2">
              Generated Reply
            </h2>

            <p className="whitespace-pre-wrap">
              {reply}
            </p>

            <button
              onClick={copyReply}
              className="mt-4 bg-green-600 text-white px-4 py-2 rounded"
            >
              Copy Reply
            </button>
          </div>
        )}
      </div>
    </main>
  );
}