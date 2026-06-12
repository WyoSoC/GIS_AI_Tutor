import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getModules, getCourse } from "../api/client";
import type { ModuleSummary } from "../types";
import { ChevronRight, BookOpen, HelpCircle, ArrowLeft } from "lucide-react";

export default function CoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<ModuleSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    Promise.all([getCourse(courseId), getModules(courseId)])
      .then(([c, m]) => { setCourse(c); setModules(m); })
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) return <div className="text-center py-20 text-gray-400">Loading…</div>;
  if (!course) return <div className="text-center py-20 text-red-500">Course not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to="/" className="inline-flex items-center gap-1 text-gis-600 hover:text-gis-800 text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to courses
      </Link>

      <div className="bg-gis-700 text-white rounded-xl p-6 mb-8">
        <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full mb-2 inline-block">
          {course.code} · {course.level === "undergraduate" ? "Undergraduate" : "Graduate"}
        </span>
        <h1 className="text-2xl font-bold mt-1">{course.title}</h1>
        <p className="text-gis-100 mt-2 text-sm">{course.description}</p>
      </div>

      <h2 className="text-lg font-semibold text-gray-700 mb-4">Modules</h2>
      <div className="space-y-3">
        {modules.map((mod, idx) => (
          <Link
            key={mod.id}
            to={`/courses/${courseId}/modules/${mod.id}`}
            className="card flex items-center justify-between hover:shadow-md hover:border-gis-200 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-gis-100 text-gis-700 flex items-center justify-center font-bold text-sm shrink-0">
                {idx + 1}
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 group-hover:text-gis-700 transition-colors">
                  {mod.title}
                </h3>
                <p className="text-sm text-gray-500 mt-0.5">{mod.description}</p>
                <div className="flex gap-3 mt-2">
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <BookOpen className="w-3 h-3" /> {mod.topic_count} topic{mod.topic_count !== 1 ? "s" : ""}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <HelpCircle className="w-3 h-3" /> {mod.quiz_count} quiz question{mod.quiz_count !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gis-500 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
