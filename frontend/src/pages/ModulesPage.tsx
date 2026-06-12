import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { getAllModules } from "../api/client";
import { BookOpen, HelpCircle, ChevronRight, GraduationCap, Search } from "lucide-react";

type FlatModule = {
  id: string;
  title: string;
  description: string;
  topic_count: number;
  quiz_count: number;
  course_id: string;
  course_code: string;
  course_title: string;
  course_level: string;
};

type LevelFilter = "all" | "undergraduate" | "graduate";

export default function ModulesPage() {
  const [modules, setModules] = useState<FlatModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAllModules()
      .then(setModules)
      .catch(() => setError("Failed to load modules. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return modules.filter((m) => {
      const matchLevel = levelFilter === "all" || m.course_level === levelFilter;
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.course_title.toLowerCase().includes(q) ||
        m.course_code.toLowerCase().includes(q);
      return matchLevel && matchSearch;
    });
  }, [modules, levelFilter, search]);

  if (loading) return <div className="text-center py-20 text-gray-400">Loading modules…</div>;
  if (error) return <div className="text-center py-20 text-red-500">{error}</div>;

  const counts = {
    all: modules.length,
    undergraduate: modules.filter((m) => m.course_level === "undergraduate").length,
    graduate: modules.filter((m) => m.course_level === "graduate").length,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">All Modules</h1>
        <p className="text-gray-500 mt-1">
          Browse every module directly — pick by topic, not by course.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Level tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {(["all", "undergraduate", "graduate"] as LevelFilter[]).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize whitespace-nowrap ${
                levelFilter === lvl
                  ? "bg-white text-gis-700 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {lvl === "all" ? "All" : lvl === "undergraduate" ? "Undergrad" : "Graduate"}
              <span className="ml-1.5 text-xs opacity-60">{counts[lvl]}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search modules…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-gis-400 bg-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No modules match your search.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((mod) => (
            <Link
              key={mod.id}
              to={`/courses/${mod.course_id}/modules/${mod.id}`}
              className="card flex flex-col justify-between hover:shadow-md hover:border-gis-200 transition-all group"
            >
              <div>
                {/* Course badge */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-semibold bg-gis-100 text-gis-700 px-2 py-0.5 rounded-full">
                    {mod.course_code}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <GraduationCap className="w-3 h-3" />
                    {mod.course_level === "undergraduate" ? "Undergrad" : "Graduate"}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-800 mb-1 group-hover:text-gis-700 transition-colors leading-snug">
                  {mod.title}
                </h3>
                <p className="text-sm text-gray-500 line-clamp-2 mb-3">{mod.description}</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex gap-3">
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <BookOpen className="w-3 h-3" />
                    {mod.topic_count} topic{mod.topic_count !== 1 ? "s" : ""}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <HelpCircle className="w-3 h-3" />
                    {mod.quiz_count} quiz{mod.quiz_count !== 1 ? " questions" : " question"}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gis-500 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
