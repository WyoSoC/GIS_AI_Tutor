import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import CoursePage from "./pages/CoursePage";
import ModulePage from "./pages/ModulePage";
import ModulesPage from "./pages/ModulesPage";
import TutorPage from "./pages/TutorPage";

export default function App() {
  return (
    <BrowserRouter basename="/gis_tutor">
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/courses/:courseId" element={<CoursePage />} />
            <Route path="/courses/:courseId/modules/:moduleId" element={<ModulePage />} />
            <Route path="/tutor" element={<TutorPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
