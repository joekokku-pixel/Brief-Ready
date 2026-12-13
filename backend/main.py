
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re

app = FastAPI(title="BriefReady API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class RequestInput(BaseModel):
    text: str


VAGUE_WORDS = [
    "modern", "simple", "quickly", "asap",
    "professional", "attractive", "beautiful",
    "user-friendly", "easy to use", "intuitive",
    "affordable", "soon", "high quality"
]


def analyse_request(original):
    sentences = [
        s.strip() for s in re.split(r'(?<=[.!?])\s+|\n+', original)
        if s.strip()
    ]

    confirmed = []
    unclear = []

    for sentence in sentences:
        found = [
            word for word in VAGUE_WORDS
            if word in sentence.lower()
        ]

        if found:
            unclear.append({
                "text": sentence,
                "evidence": sentence,
                "reason": "Vague wording: " + ", ".join(found)
            })
        else:
            confirmed.append({
                "text": sentence,
                "evidence": sentence
            })

    lower = original.lower()

    checks = [
        (["deadline", "by ", "before ", "asap"],
         "What is the exact project deadline?"),
        (["page", "pages", "website"],
         "How many pages are required?"),
        (["content", "text", "copy"],
         "Who will provide the written content?"),
        (["feature", "payment", "booking", "login", "cart"],
         "What specific features are required?"),
        (["budget", "₹", "$"],
         "What is the expected project budget?"),
        (["complete", "deliverable", "approval"],
         "What defines successful completion?")
    ]

    missing = [
        question for keywords, question in checks
        if not any(word in lower for word in keywords)
    ]

    questions = [
        f'Could you clarify: "{item["text"]}"?'
        for item in unclear
    ] + missing

    return {
        "original_text": original,
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "questions": questions,
        "mode": "DEMO"
    }


@app.get("/")
def home():
    return {"message": "BriefReady API is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/analyse")
def analyse(data: RequestInput):
    original = data.text.strip()

    if not original:
        return {"error": "Please enter a project request."}

    if len(original) > 10000:
        return {"error": "Request is too long."}

    return analyse_request(original)


@app.post("/generate-brief")
def generate_brief(data: RequestInput):
    original = data.text.strip()

    if not original:
        return {"error": "Please enter a project request."}

    result = analyse_request(original)

    brief = "PROJECT BRIEF\n\n"
    brief += "ORIGINAL REQUEST\n" + original + "\n\n"

    brief += "CONFIRMED REQUIREMENTS\n"
    for item in result["confirmed"]:
        brief += "- " + item["text"] + "\n"

    brief += "\nUNCLEAR REQUIREMENTS\n"
    for item in result["unclear"]:
        brief += "- " + item["text"] + "\n"

    brief += "\nMISSING INFORMATION\n"
    for item in result["missing"]:
        brief += "- " + item + "\n"

    brief += "\nCLIENT QUESTIONS\n"
    for question in result["questions"]:
        brief += "- " + question + "\n"

    return {
        **result,
        "brief": brief
    }
