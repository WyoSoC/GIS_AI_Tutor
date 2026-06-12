import { Link, useLocation } from "react-router-dom";
import { MapPin, BookOpen, Layers, MessageSquare } from "lucide-react";

export default function Navbar() {
  const loc = useLocation();

  const nav = [
    { to: "/", label: "Courses", Icon: BookOpen },
    { to: "/modules", label: "Modules", Icon: Layers },
    { to: "/tutor", label: "AI Tutor", Icon: MessageSquare },
  ];

  return (
    <header className="bg-gis-700 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl hover:text-gis-100 transition-colors">
          <MapPin className="w-6 h-6" />
          GIS AI Tutor
        </Link>
        <nav className="flex items-center gap-1">
          {nav.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                loc.pathname === to
                  ? "bg-gis-500 text-white"
                  : "text-gis-100 hover:bg-gis-600"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
