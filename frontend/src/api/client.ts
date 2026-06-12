import axios from "axios";
import type { CourseSummary, ModuleSummary, Module, RAGResponse, QuizResult } from "../types";

const api = axios.create({ baseURL: "/gis_tutor/api" });

export const getCourses = (): Promise<CourseSummary[]> =>
  api.get("/courses").then((r) => r.data);

export const getCourse = (id: string) =>
  api.get(`/courses/${id}`).then((r) => r.data);

export const getModules = (courseId: string): Promise<ModuleSummary[]> =>
  api.get(`/courses/${courseId}/modules`).then((r) => r.data);

export const getAllModules = (): Promise<(ModuleSummary & {
  course_id: string;
  course_code: string;
  course_title: string;
  course_level: string;
})[]> => api.get("/courses/modules/all").then((r) => r.data);

export const getModule = (courseId: string, moduleId: string): Promise<Module> =>
  api.get(`/courses/${courseId}/modules/${moduleId}`).then((r) => r.data);

export const getQuiz = (moduleId: string) =>
  api.get(`/quiz/${moduleId}`).then((r) => r.data);

export const submitQuiz = (moduleId: string, answers: Record<string, string>): Promise<QuizResult> =>
  api.post("/quiz/submit", { module_id: moduleId, answers }).then((r) => r.data);

export const queryRAG = (question: string, topK = 5): Promise<RAGResponse> =>
  api.post("/rag/query", { question, top_k: topK }).then((r) => r.data);
