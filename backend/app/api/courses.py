import json
from fastapi import APIRouter, HTTPException
from app.core.config import settings

router = APIRouter(prefix="/api/courses", tags=["courses"])

_courses_cache: list | None = None


def _load_courses() -> list:
    global _courses_cache
    if _courses_cache is None:
        with open(settings.courses_json) as f:
            _courses_cache = json.load(f)
    return _courses_cache


@router.get("")
def list_courses():
    courses = _load_courses()
    return [
        {
            "id": c["id"],
            "code": c["code"],
            "title": c["title"],
            "level": c["level"],
            "description": c["description"],
            "module_count": len(c["modules"]),
        }
        for c in courses
    ]


@router.get("/modules/all")
def list_all_modules():
    """Return every module across all courses, with parent course metadata attached."""
    courses = _load_courses()
    result = []
    for c in courses:
        for m in c["modules"]:
            result.append({
                "id": m["id"],
                "title": m["title"],
                "description": m["description"],
                "topic_count": len(m["topics"]),
                "quiz_count": len(m["quiz"]),
                "course_id": c["id"],
                "course_code": c["code"],
                "course_title": c["title"],
                "course_level": c["level"],
            })
    return result


@router.get("/{course_id}")
def get_course(course_id: str):
    courses = _load_courses()
    course = next((c for c in courses if c["id"] == course_id), None)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


@router.get("/{course_id}/modules")
def list_modules(course_id: str):
    courses = _load_courses()
    course = next((c for c in courses if c["id"] == course_id), None)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return [
        {
            "id": m["id"],
            "title": m["title"],
            "description": m["description"],
            "topic_count": len(m["topics"]),
            "quiz_count": len(m["quiz"]),
        }
        for m in course["modules"]
    ]


@router.get("/{course_id}/modules/{module_id}")
def get_module(course_id: str, module_id: str):
    courses = _load_courses()
    course = next((c for c in courses if c["id"] == course_id), None)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    module = next((m for m in course["modules"] if m["id"] == module_id), None)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module
