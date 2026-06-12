import { useState, useRef, useEffect } from "react";
import { queryRAG } from "../api/client";
import type { RAGResponse } from "../types";
import { Send, Bot, User, BookOpen, Loader, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: RAGResponse["sources"];
  timestamp: number;
}

const STORAGE_KEY = "gis_tutor_chat_history";

const WELCOME: Message = {
  role: "assistant",
  content:
    "Hello! I'm your GIS AI Tutor. I can answer questions about GIS concepts, spatial analysis, remote sensing, cartography, and more — drawing directly from your course textbooks. What would you like to learn today?",
  timestamp: Date.now(),
};

function loadHistory(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Message[];
  } catch {
    // corrupted storage — start fresh
  }
  return [WELCOME];
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  return isToday
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" }) +
        " " +
        d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function TutorPage() {
  const [messages, setMessages] = useState<Message[]>(loadHistory);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Persist to localStorage whenever messages change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: q, timestamp: Date.now() }]);
    setInput("");
    setLoading(true);

    try {
      const res = await queryRAG(q);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer, sources: res.sources, timestamp: Date.now() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please make sure the backend and Ollama are running.",
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = () => {
    const fresh: Message[] = [{ ...WELCOME, timestamp: Date.now() }];
    setMessages(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const nonWelcomeCount = messages.filter((m) => m.role === "user").length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-4rem)]">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Bot className="w-5 h-5 text-gis-600" /> AI Tutor
          </h1>
          <p className="text-sm text-gray-500">
            Ask any GIS question — answers are sourced from course textbooks.
          </p>
        </div>
        {nonWelcomeCount > 0 && (
          <button
            onClick={clearHistory}
            title="Clear chat history"
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear history
          </button>
        )}
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === "user" ? "bg-gis-600 text-white" : "bg-gray-100 text-gis-700"
              }`}
            >
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div
              className={`max-w-[80%] ${
                msg.role === "user" ? "items-end" : "items-start"
              } flex flex-col gap-1`}
            >
              <div
                className={`rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-gis-600 text-white rounded-tr-sm"
                    : "bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm"
                }`}
              >
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>

              <span className={`text-[10px] text-gray-400 px-1 ${msg.role === "user" ? "text-right" : ""}`}>
                {formatTime(msg.timestamp)}
              </span>

              {/* Source citations */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="space-y-1 w-full">
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> Sources
                  </p>
                  {msg.sources.map((src, j) => (
                    <div key={j} className="bg-gis-50 border border-gis-100 rounded-lg px-3 py-2 text-xs">
                      <p className="font-semibold text-gis-700">
                        {src.book} · p.{src.page}
                      </p>
                      <p className="text-gray-500 mt-0.5 line-clamp-2">{src.excerpt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gray-100 text-gis-700 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 text-sm text-gray-400 shadow-sm">
              <Loader className="w-4 h-4 animate-spin" /> Thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm flex items-end gap-2 p-3">
        <textarea
          ref={inputRef}
          rows={1}
          className="flex-1 resize-none text-sm focus:outline-none text-gray-800 placeholder:text-gray-400 max-h-32"
          placeholder="Ask a GIS question… (Enter to send, Shift+Enter for newline)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
        />
        <button
          onClick={send}
          disabled={!input.trim() || loading}
          className="w-9 h-9 rounded-lg bg-gis-600 text-white flex items-center justify-center hover:bg-gis-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
