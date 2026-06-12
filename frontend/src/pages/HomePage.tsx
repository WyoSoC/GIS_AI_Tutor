import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCourses } from "../api/client";
import type { CourseSummary } from "../types";
import { BookOpen, GraduationCap, Layers } from "lucide-react";

export default function HomePage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch(() => setError("Failed to load courses. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  const undergrad = courses.filter((c) => c.level === "undergraduate");
  const grad = courses.filter((c) => c.level === "graduate");

  if (loading) return <div className="text-center py-20 text-gray-400">Loading courses…</div>;
  if (error) return <div className="text-center py-20 text-red-500">{error}</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Hero */}
      <div className="bg-gradient-to-br from-gis-700 to-gis-900 rounded-2xl text-white p-8 mb-10">
        <h1 className="text-3xl font-bold mb-2">GIS AI Tutor</h1>
        <p className="text-gis-100 text-lg max-w-2xl">
          Interactive learning for Geographic Information Science &amp; Technology.
          Explore modules, test your knowledge with quizzes, and ask the AI tutor
          questions backed by your course textbooks.
        </p>
      </div>

      {/* Undergrad */}
      <CourseSection title="Undergraduate Courses" courses={undergrad} Icon={BookOpen} />
      {/* Grad */}
      <CourseSection title="Graduate Courses" courses={grad} Icon={GraduationCap} />
    </div>
  );
}

function CourseSection({
  title,
  courses,
  Icon,
}: {
  title: string;
  courses: CourseSummary[];
  Icon: React.ElementType;
}) {
  return (
    <section className="mb-10">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-gray-700 mb-4">
        <Icon className="w-5 h-5 text-gis-600" />
        {title}
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((c) => (
          <Link key={c.id} to={`/courses/${c.id}`} className="card hover:shadow-md hover:border-gis-200 transition-all group">
            <div className="flex items-start justify-between mb-2">
              <span className="text-xs font-semibold bg-gis-100 text-gis-700 px-2 py-0.5 rounded-full">
                {c.code}
              </span>
              <span className="flex items-center gap-1 text-xs text-gray-400">
                <Layers className="w-3 h-3" />
                {c.module_count} module{c.module_count !== 1 ? "s" : ""}
              </span>
            </div>
            <h3 className="font-semibold text-gray-800 mb-1 group-hover:text-gis-700 transition-colors">
              {c.title}
            </h3>
            <p className="text-sm text-gray-500 line-clamp-2">{c.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
