import json
from fastapi import APIRouter, HTTPException
from app.core.config import settings
from app.models.schemas import QuizSubmission, QuizResult

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


def _load_courses() -> list:
    with open(settings.courses_json) as f:
        return json.load(f)


def _find_module(module_id: str):
    for course in _load_courses():
        for module in course["modules"]:
            if module["id"] == module_id:
                return module
    return None


@router.get("/{module_id}")
def get_quiz(module_id: str):
    module = _find_module(module_id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    # Strip correct answers before sending to client
    questions = []
    for q in module["quiz"]:
        questions.append({
            "id": q["id"],
            "type": q["type"],
            "question": q["question"],
            "options": q.get("options"),
        })
    return {"module_id": module_id, "questions": questions}


@router.post("/submit", response_model=QuizResult)
def submit_quiz(submission: QuizSubmission):
    module = _find_module(submission.module_id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    quiz_map = {q["id"]: q for q in module["quiz"]}
    score = 0
    feedback = []

    for q_id, user_answer in submission.answers.items():
        q = quiz_map.get(q_id)
        if not q:
            continue
        correct = q["correct_answer"]
        is_correct = user_answer.strip().lower() == correct.strip().lower()
        if is_correct:
            score += 1
        feedback.append({
            "question_id": q_id,
            "question": q["question"],
            "user_answer": user_answer,
            "correct_answer": correct,
            "is_correct": is_correct,
            "explanation": q["explanation"],
        })

    return QuizResult(score=score, total=len(quiz_map), feedback=feedback)
