import { useState, useRef, useEffect } from "react";

export default function App() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([
    {
      type: "bot",
      text: "👋 Hello! I'm your AI support assistant. Ask me anything about your issue.",
    },
  ]);
  const [searchHistory, setSearchHistory] = useState([]);

  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("searchHistory");
      if (stored) {
        setSearchHistory(JSON.parse(stored));
      }
    } catch (err) {
      console.warn("Failed to load search history", err);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
    } catch (err) {
      console.warn("Failed to persist search history", err);
    }
  }, [searchHistory]);

  const saveHistory = (queryText) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    setSearchHistory((prev) => {
      const withoutDuplicate = prev.filter((item) => item.query !== trimmed);
      return [
        { query: trimmed, timestamp: new Date().toISOString() },
        ...withoutDuplicate,
      ].slice(0, 12);
    });
  };

  const submitQuery = async (queryText) => {
    const userText = queryText.trim();
    if (!userText) return;

    saveHistory(userText);
    setQuery("");

    setMessages((prev) => [
      ...prev,
      { type: "user", text: userText },
      { type: "bot", text: "Typing..." },
    ]);

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/ask?query=${encodeURIComponent(userText)}`
      );

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      console.log("API Response:", data);

      setMessages((prev) => {
        const updated = [...prev];
        updated.pop(); // remove typing

        const tickets = data.retrieved_tickets || data.results || [];
        const finalAnswer = data.final_answer;

        if (tickets.length > 0) {
          const formatted = tickets
            .map(
              (r, i) =>
                `🔹 ${i + 1}. ${r.issue}\n➡ ${r.resolution} (${r.category})`
            )
            .join("\n\n");

          updated.push({
            type: "bot",
            text: finalAnswer ? `${finalAnswer}\n\n${formatted}` : formatted,
          });
        } else if (finalAnswer) {
          updated.push({
            type: "bot",
            text: finalAnswer,
          });
        } else {
          updated.push({
            type: "bot",
            text: "No relevant solution found.",
          });
        }

        return updated;
      });
    } catch (err) {
      console.error("Fetch error:", err);

      setMessages((prev) => {
        const updated = [...prev];
        updated.pop();

        updated.push({
          type: "bot",
          text: "⚠️ Cannot connect to backend",
        });

        return updated;
      });
    }
  };

  const handleSend = () => submitQuery(query);

  const handleSelectHistory = (historyQuery) => {
    setQuery(historyQuery);
    submitQuery(historyQuery);
  };

  const handleNewQuery = () => {
    setMessages([
      {
        type: "bot",
        text: "👋 Hello! I'm your AI support assistant. Ask me anything about your issue.",
      },
    ]);
    setQuery("");
  };

  const clearHistory = () => setSearchHistory([]);

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        fontFamily: "Arial, sans-serif",
        background: "#eaf3ff",
      }}
    >
      {/* Sidebar */}
      <div
        style={{
          width: 260,
          background: "#dbeafe",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={handleNewQuery}
          style={{
            width: "100%",
            padding: 10,
            cursor: "pointer",
            background: "#bfdbfe",
            border: "none",
            borderRadius: 8,
          }}
        >
          New Query
        </button>

        <button
          type="button"
          style={{
            width: "100%",
            padding: 10,
            background: "#eff6ff",
            border: "none",
            borderRadius: 8,
          }}
        >
          About Project
        </button>

        <div style={{ marginTop: 10 }}>
          <div
            style={{
              fontWeight: "700",
              marginBottom: 10,
              color: "#1d4ed8",
            }}
          >
            Search History
          </div>
          {searchHistory.length === 0 ? (
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: "#eff6ff",
                color: "#334155",
              }}
            >
              No recent searches yet.
            </div>
          ) : (
            <div
              style={{
                maxHeight: 320,
                overflowY: "auto",
                display: "grid",
                gap: 8,
              }}
            >
              {searchHistory.map((item, idx) => (
                <button
                  key={`${item.query}-${idx}`}
                  type="button"
                  onClick={() => handleSelectHistory(item.query)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #c7d2fe",
                    background: "#ffffff",
                    cursor: "pointer",
                    color: "#0f172a",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{item.query}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          )}

          {searchHistory.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              style={{
                marginTop: 10,
                width: "100%",
                padding: 10,
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                cursor: "pointer",
                color: "#475569",
              }}
            >
              Clear History
            </button>
          )}
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div
          style={{
            padding: 15,
            borderBottom: "1px solid #c7d2fe",
            background: "#ffffff",
          }}
        >
          <strong style={{ color: "#2563eb" }}>SupportSphere AI</strong>
        </div>

        {/* Chat */}
        <div
          ref={chatRef}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 20,
          }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                textAlign: msg.type === "user" ? "right" : "left",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  padding: 10,
                  borderRadius: 12,
                  whiteSpace: "pre-line",
                  background: msg.type === "user" ? "#3b82f6" : "#dbeafe",
                  color: msg.type === "user" ? "#fff" : "#1e3a8a",
                }}
              >
                {msg.text}
              </span>
            </div>
          ))}
        </div>

        {/* Input */}
        <div
          style={{
            display: "flex",
            padding: 10,
            borderTop: "1px solid #c7d2fe",
            background: "#ffffff",
          }}
        >
          <input
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 8,
              border: "1px solid #93c5fd",
              outline: "none",
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type your issue..."
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />

          <button
            type="button"
            onClick={handleSend}
            style={{
              marginLeft: 10,
              padding: "10px 15px",
              cursor: "pointer",
              background: "#3b82f6",
              color: "#fff",
              border: "none",
              borderRadius: 8,
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
