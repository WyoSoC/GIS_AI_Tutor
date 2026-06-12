import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { getModule, submitQuiz } from "../api/client";
import type { Module, QuizResult, KeyConcept, Example } from "../types";
import { ArrowLeft, CheckCircle, XCircle, Tag, X, Code2, Lightbulb, LayoutList } from "lucide-react";
import ReactMarkdown from "react-markdown";

// ── Concept bubble ──────────────────────────────────────────────────────────

function ConceptChips({ concepts }: { concepts: KeyConcept[] }) {
  const [active, setActive] = useState<KeyConcept | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setActive(null);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref}>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1">
        <Tag className="w-3 h-3" /> Key Concepts
        <span className="ml-1 font-normal normal-case opacity-70">(click to define)</span>
      </p>
      <div className="flex flex-wrap gap-2 mb-2">
        {concepts.map((kc) => {
          const isActive = active?.term === kc.term;
          return (
            <button
              key={kc.term}
              onClick={() => setActive(isActive ? null : kc)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                isActive
                  ? "bg-gis-600 text-white border-gis-600 shadow"
                  : "bg-gis-50 text-gis-700 border-gis-200 hover:bg-gis-100 hover:border-gis-400"
              }`}
            >
              {kc.term}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-2 bg-gis-50 border border-gis-200 rounded-xl px-4 py-3 text-sm relative animate-fade-in">
          <button
            onClick={() => setActive(null)}
            className="absolute top-2 right-2 text-gray-300 hover:text-gray-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <p className="font-semibold text-gis-800 mb-1">{active.term}</p>
          <p className="text-gray-600 leading-relaxed pr-4">{active.definition}</p>
        </div>
      )}
    </div>
  );
}

// ── Example blocks ───────────────────────────────────────────────────────────

const EXAMPLE_META = {
  scenario: {
    Icon: Lightbulb,
    label: "Real-World Example",
    wrap: "bg-amber-50 border-amber-200 text-amber-900",
    header: "text-amber-700",
    icon: "text-amber-500",
  },
  code: {
    Icon: Code2,
    label: "Code",
    wrap: "bg-gray-900 border-gray-700 text-gray-100",
    header: "text-gray-400",
    icon: "text-green-400",
  },
  diagram: {
    Icon: LayoutList,
    label: "Diagram",
    wrap: "bg-gray-50 border-gray-200 text-gray-800",
    header: "text-gray-500",
    icon: "text-gray-400",
  },
};

function ExampleBlock({ ex }: { ex: Example }) {
  const meta = EXAMPLE_META[ex.type];
  const { Icon } = meta;

  return (
    <div className={`rounded-xl border ${meta.wrap} overflow-hidden`}>
      <div className={`flex items-center gap-2 px-4 py-2 border-b ${ex.type === "code" ? "border-gray-700" : "border-inherit"}`}>
        <Icon className={`w-3.5 h-3.5 ${meta.icon}`} />
        <span className={`text-xs font-semibold uppercase tracking-wide ${meta.header}`}>
          {meta.label}
        </span>
        <span className={`text-xs ${meta.header} opacity-80`}>— {ex.title}</span>
      </div>
      {ex.type === "code" ? (
        <pre className="px-4 py-3 text-xs font-mono overflow-x-auto leading-relaxed whitespace-pre">
          {ex.body}
        </pre>
      ) : (
        <div className={`px-4 py-3 text-sm leading-relaxed ${ex.type === "diagram" ? "font-mono whitespace-pre text-xs" : ""}`}>
          {ex.body}
        </div>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function ModulePage() {
  const { courseId, moduleId } = useParams<{ courseId: string; moduleId: string }>();
  const [module, setModule] = useState<Module | null>(null);
  const [activeTab, setActiveTab] = useState<"content" | "quiz">("content");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!courseId || !moduleId) return;
    getModule(courseId, moduleId).then(setModule);
  }, [courseId, moduleId]);

  if (!module) return <div className="text-center py-20 text-gray-400">Loading…</div>;

  const handleSubmit = async () => {
    if (!moduleId) return;
    setSubmitting(true);
    try {
      const res = await submitQuiz(moduleId, answers);
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  };

  const allAnswered = module.quiz.every((q) => answers[q.id]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        to={`/courses/${courseId}`}
        className="inline-flex items-center gap-1 text-gis-600 hover:text-gis-800 text-sm mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to course
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">{module.title}</h1>
        <p className="text-gray-500 mt-1">{module.description}</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-6">
        {(["content", "quiz"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setResult(null); }}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? "bg-white text-gis-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab === "quiz" ? `Quiz (${module.quiz.length})` : "Content"}
          </button>
        ))}
      </div>

      {/* Content tab */}
      {activeTab === "content" && (
        <div className="space-y-6">
          {module.topics.map((topic, i) => (
            <div key={i} className="card space-y-4">
              <h2 className="text-lg font-semibold text-gray-800">{topic.title}</h2>

              <div className="prose prose-sm max-w-none text-gray-700">
                <ReactMarkdown>{topic.content}</ReactMarkdown>
              </div>

              {/* Examples */}
              {topic.examples && topic.examples.length > 0 && (
                <div className="space-y-3">
                  {topic.examples.map((ex, j) => (
                    <ExampleBlock key={j} ex={ex} />
                  ))}
                </div>
              )}

              {/* Key concepts */}
              {topic.key_concepts.length > 0 && (
                <ConceptChips concepts={topic.key_concepts} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Quiz tab */}
      {activeTab === "quiz" && !result && (
        <div className="space-y-6">
          {module.quiz.map((q, i) => (
            <div key={q.id} className="card">
              <p className="font-medium text-gray-800 mb-3">
                <span className="text-gis-600 font-bold mr-2">{i + 1}.</span>
                {q.question}
              </p>
              {q.options ? (
                <div className="space-y-2">
                  {q.options.map((opt) => (
                    <label key={opt} className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className="accent-gis-600"
                      />
                      <span className={`text-sm ${answers[q.id] === opt ? "text-gis-700 font-medium" : "text-gray-600"}`}>
                        {opt}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:border-gis-400"
                  placeholder="Type your answer…"
                  value={answers[q.id] || ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                />
              )}
            </div>
          ))}
          <button
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Grading…" : "Submit Quiz"}
          </button>
        </div>
      )}

      {/* Quiz result */}
      {result && (
        <div className="space-y-4">
          <div className={`card text-center ${result.score === result.total ? "border-green-300 bg-green-50" : "border-yellow-300 bg-yellow-50"}`}>
            <div className="text-4xl font-bold text-gray-800 mb-1">
              {result.score} / {result.total}
            </div>
            <p className="text-gray-600">
              {result.score === result.total
                ? "Perfect score! Excellent work."
                : result.score >= result.total / 2
                ? "Good effort! Review the explanations below."
                : "Keep studying — the explanations below will help."}
            </p>
          </div>

          {result.feedback.map((fb, i) => (
            <div key={fb.question_id} className={`card border-l-4 ${fb.is_correct ? "border-l-green-400" : "border-l-red-400"}`}>
              <div className="flex items-start gap-2 mb-2">
                {fb.is_correct
                  ? <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                  : <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
                <p className="font-medium text-gray-800 text-sm">
                  <span className="text-gis-600 font-bold mr-1">{i + 1}.</span>
                  {fb.question}
                </p>
              </div>
              {!fb.is_correct && (
                <p className="text-sm text-red-600 mb-1 ml-7">
                  Your answer: <strong>{fb.user_answer}</strong> · Correct: <strong>{fb.correct_answer}</strong>
                </p>
              )}
              <p className="text-sm text-gray-600 ml-7 bg-gray-50 p-2 rounded-lg">{fb.explanation}</p>
            </div>
          ))}

          <button onClick={() => { setResult(null); setAnswers({}); }} className="btn-secondary">
            Retry Quiz
          </button>
        </div>
      )}
    </div>
  );
}
