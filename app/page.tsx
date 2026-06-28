"use client";

import { useState, useRef, useEffect } from "react";

type Tone = "professional" | "friendly" | "concise" | "apologetic";

interface GeneratedEmail {
  id: number;
  originalEmail: string;
  generatedReply: string;
  modelUsed: string;
  tone: string;
  createdAt: string;
}

const TONES: { id: Tone; label: string; desc: string }[] = [
  { id: "professional", label: "Professional", desc: "Formal & polished" },
  { id: "friendly", label: "Friendly", desc: "Warm & approachable" },
  { id: "concise", label: "Concise", desc: "Brief & direct" },
  { id: "apologetic", label: "Apologetic", desc: "Empathetic & sorry" },
];

const CHAR_LIMIT = 4000;

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<GeneratedEmail[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const replyRef = useRef<HTMLDivElement>(null);

  const charCount = email.length;
  const isOverLimit = charCount > CHAR_LIMIT;

  const generateReply = async () => {
    if (!email.trim() || isOverLimit) return;
    setLoading(true);
    setError("");
    setReply("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, tone }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setReply(data.reply);
      setTimeout(() => replyRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyReply = async () => {
    if (!reply) return;
    await navigator.clipboard.writeText(reply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/emails?limit=20");
      const data = await res.json();
      if (res.ok) setHistory(data.emails ?? []);
    } catch {
      // silently fail
    } finally {
      setHistoryLoading(false);
    }
  };

  const toggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && history.length === 0) loadHistory();
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
      {/* Header */}
      <header style={{ borderBottom: "1px solid var(--border)", background: "var(--surface)" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "18px 24px", display: "flex", alignItems: "baseline", gap: 12 }}>
          <h1
            className="font-display"
            style={{ fontSize: 26, fontWeight: 600, color: "var(--dark)", letterSpacing: "-0.5px", lineHeight: 1 }}
          >
            Replify
          </h1>
          <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 300 }}>
            AI-powered email replies
          </span>
        </div>
      </header>

      {/* Main */}
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px 80px" }}>

        {/* Tone selector */}
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>
            Reply tone
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {TONES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTone(t.id)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: tone === t.id ? "1.5px solid var(--accent)" : "1.5px solid var(--border)",
                  background: tone === t.id ? "var(--accent)" : "var(--surface)",
                  color: tone === t.id ? "white" : "var(--dark)",
                  fontSize: 13,
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: tone === t.id ? 500 : 300,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {t.label}
                <span style={{
                  display: "block",
                  fontSize: 11,
                  opacity: tone === t.id ? 0.85 : 0.6,
                  fontWeight: 300,
                  lineHeight: 1.2,
                  marginTop: 2,
                }}>
                  {t.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Input area */}
        <div style={{ marginBottom: 20 }}>
          <div style={{
            position: "relative",
            border: "1.5px solid var(--border)",
            borderRadius: 10,
            background: "var(--surface)",
            transition: "border-color 0.15s",
          }}>
            <textarea
              rows={10}
              placeholder={"Paste the email you received here...\n\nExample: Hi, I wanted to follow up on our meeting last Tuesday..."}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                padding: "18px 20px 48px",
                background: "transparent",
                border: "none",
                outline: "none",
                resize: "vertical",
                fontSize: 14,
                lineHeight: 1.7,
                color: "var(--dark)",
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: 300,
              }}
            />
            <div style={{
              position: "absolute",
              bottom: 12,
              right: 16,
              fontSize: 11,
              color: isOverLimit ? "#C0392B" : "var(--muted)",
              fontWeight: 400,
            }}>
              {charCount.toLocaleString()} / {CHAR_LIMIT.toLocaleString()}
            </div>
          </div>
          {isOverLimit && (
            <p style={{ marginTop: 6, fontSize: 12, color: "#C0392B" }}>
              Email exceeds {CHAR_LIMIT.toLocaleString()} character limit. Please shorten it.
            </p>
          )}
        </div>

        {/* Generate button */}
        <button
          onClick={generateReply}
          disabled={loading || !email.trim() || isOverLimit}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 28px",
            borderRadius: 8,
            border: "none",
            background: loading || !email.trim() || isOverLimit ? "var(--border)" : "var(--accent)",
            color: loading || !email.trim() || isOverLimit ? "var(--muted)" : "white",
            fontSize: 14,
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 500,
            cursor: loading || !email.trim() || isOverLimit ? "not-allowed" : "pointer",
            transition: "background 0.15s ease",
            letterSpacing: "0.01em",
          }}
        >
          {loading && <span className="spinner" />}
          {loading ? "Generating reply…" : "Generate Reply"}
        </button>

        {/* Error */}
        {error && (
          <div
            className="animate-fade-up"
            style={{
              marginTop: 20,
              padding: "14px 18px",
              borderRadius: 8,
              background: "#FEF2F2",
              border: "1px solid #FCA5A5",
              color: "#991B1B",
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div
            className="animate-fade-up"
            style={{
              marginTop: 28,
              border: "1.5px solid var(--border)",
              borderRadius: 10,
              padding: "22px 24px",
              background: "var(--reply-bg)",
            }}
          >
            <div className="skeleton" style={{ height: 13, width: "60%", marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 13, width: "100%", marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 13, width: "90%", marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 13, width: "95%", marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 13, width: "80%", marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 13, width: "50%" }} />
          </div>
        )}

        {/* Reply */}
        {!loading && reply && (
          <div
            ref={replyRef}
            className="animate-fade-up"
            style={{
              marginTop: 28,
              border: "1.5px solid var(--border-hover)",
              borderRadius: 10,
              overflow: "hidden",
              background: "var(--reply-bg)",
            }}
          >
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 20px",
              borderBottom: "1px solid var(--border)",
              background: "var(--surface)",
            }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 500, color: "var(--dark)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  Generated Reply
                </span>
                <span style={{
                  marginLeft: 10,
                  fontSize: 11,
                  color: "var(--muted)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  border: "1px solid var(--border)",
                  background: "var(--bg)",
                  textTransform: "capitalize",
                }}>
                  {tone}
                </span>
              </div>
              <button
                onClick={copyReply}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid var(--border)",
                  background: copied ? "#ECFDF5" : "var(--surface)",
                  color: copied ? "#065F46" : "var(--dark)",
                  fontSize: 12,
                  fontFamily: "'DM Sans', sans-serif",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div style={{ padding: "22px 24px" }}>
              <p style={{
                fontSize: 14,
                lineHeight: 1.85,
                color: "var(--dark)",
                whiteSpace: "pre-wrap",
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: 300,
              }}>
                {reply}
              </p>
            </div>
          </div>
        )}

        {/* History toggle */}
        <div style={{ marginTop: 56, borderTop: "1px solid var(--border)", paddingTop: 28 }}>
          <button
            onClick={toggleHistory}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--muted)",
              fontSize: 13,
              fontFamily: "'DM Sans', sans-serif",
              padding: 0,
              transition: "color 0.15s",
            }}
          >
            <HistoryIcon />
            {showHistory ? "Hide history" : "Show reply history"}
          </button>

          {showHistory && (
            <div className="animate-fade-up" style={{ marginTop: 20 }}>
              {historyLoading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {[1, 2, 3].map((i) => (
                    <div key={i} style={{ border: "1.5px solid var(--border)", borderRadius: 8, padding: "16px 18px" }}>
                      <div className="skeleton" style={{ height: 11, width: "40%", marginBottom: 12 }} />
                      <div className="skeleton" style={{ height: 11, width: "85%" }} />
                    </div>
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div style={{
                  padding: "32px",
                  textAlign: "center",
                  border: "1.5px dashed var(--border)",
                  borderRadius: 10,
                  color: "var(--muted)",
                  fontSize: 13,
                }}>
                  No replies generated yet. Start by pasting an email above.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        border: "1.5px solid var(--border)",
                        borderRadius: 8,
                        background: "var(--surface)",
                        overflow: "hidden",
                        cursor: "pointer",
                        transition: "border-color 0.15s",
                      }}
                      onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                    >
                      <div style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <span style={{
                            fontSize: 11,
                            textTransform: "capitalize",
                            color: "var(--accent)",
                            fontWeight: 500,
                            marginRight: 10,
                          }}>
                            {item.tone ?? "professional"}
                          </span>
                          <span style={{ fontSize: 12, color: "var(--muted)" }}>
                            {item.originalEmail.slice(0, 70)}
                            {item.originalEmail.length > 70 ? "…" : ""}
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap", marginLeft: 12 }}>
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                      {expandedId === item.id && (
                        <div style={{ borderTop: "1px solid var(--border)", padding: "14px 18px", background: "var(--reply-bg)" }}>
                          <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10, fontWeight: 500 }}>
                            Generated reply:
                          </p>
                          <p style={{
                            fontSize: 13,
                            lineHeight: 1.75,
                            color: "var(--dark)",
                            whiteSpace: "pre-wrap",
                            fontWeight: 300,
                          }}>
                            {item.generatedReply}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
