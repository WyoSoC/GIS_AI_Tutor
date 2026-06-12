export interface KeyConcept {
  term: string;
  definition: string;
}

export interface Example {
  type: "scenario" | "code" | "diagram";
  title: string;
  body: string;
  language?: string; // for code blocks, e.g. "python"
}

export interface Topic {
  title: string;
  content: string;
  key_concepts: KeyConcept[];
  examples?: Example[];
}

export interface QuizQuestion {
  id: string;
  type: "multiple_choice" | "true_false" | "short_answer";
  question: string;
  options?: string[];
}

export interface QuizResult {
  score: number;
  total: number;
  feedback: {
    question_id: string;
    question: string;
    user_answer: string;
    correct_answer: string;
    is_correct: boolean;
    explanation: string;
  }[];
}

export interface Module {
  id: string;
  title: string;
  description: string;
  topics: Topic[];
  quiz: QuizQuestion[];
}

export interface CourseSummary {
  id: string;
  code: string;
  title: string;
  level: "undergraduate" | "graduate";
  description: string;
  module_count: number;
}

export interface ModuleSummary {
  id: string;
  title: string;
  description: string;
  topic_count: number;
  quiz_count: number;
}

export interface SourceRef {
  book: string;
  page: number;
  excerpt: string;
}

export interface RAGResponse {
  answer: string;
  sources: SourceRef[];
}
