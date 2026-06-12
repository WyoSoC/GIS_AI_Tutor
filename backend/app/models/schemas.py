from pydantic import BaseModel
from typing import Optional


class QueryRequest(BaseModel):
    question: str
    course_id: Optional[str] = None
    top_k: int = 5


class SourceRef(BaseModel):
    book: str
    page: int
    excerpt: str


class QueryResponse(BaseModel):
    answer: str
    sources: list[SourceRef]


class QuizQuestion(BaseModel):
    id: str
    type: str  # "multiple_choice" | "true_false" | "short_answer"
    question: str
    options: Optional[list[str]] = None
    correct_answer: str
    explanation: str


class QuizSubmission(BaseModel):
    module_id: str
    answers: dict[str, str]  # question_id -> answer


class QuizResult(BaseModel):
    score: int
    total: int
    feedback: list[dict]


class KeyConcept(BaseModel):
    term: str
    definition: str


class Example(BaseModel):
    type: str  # "scenario" | "code" | "diagram"
    title: str
    body: str
    language: Optional[str] = None


class Topic(BaseModel):
    title: str
    content: str
    key_concepts: list[KeyConcept]
    examples: Optional[list[Example]] = None


class Module(BaseModel):
    id: str
    title: str
    description: str
    topics: list[Topic]
    quiz: list[QuizQuestion]


class Course(BaseModel):
    id: str
    code: str
    title: str
    level: str  # "undergraduate" | "graduate"
    description: str
    modules: list[Module]
