"""Grounded analysis. The model can classify quotes; it cannot invent requirements."""
import json
import os
import re
import urllib.request
from typing import List, Literal
from pydantic import BaseModel, ValidationError

TENTATIVE = re.compile(r"\b(maybe|perhaps|might|probably|not sure|undecided|to be decided|tbd)\b", re.I)
VAGUE = re.compile(r"\b(modern|simple|quickly|asap|professional|attractive|beautiful|user.friendly|easy to use|intuitive|affordable|soon|high quality)\b", re.I)

# Each pattern looks for an answer, rather than merely a topic mention.
GAPS = [
    ("deadline", r"\b(?:by|before|on|deadline(?: is|:)?|due(?: on|:)?)\s+(?:\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)", "What is the exact project deadline?"),
    ("pages", r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b|\b(?:single.page|homepage only)\b", "How many pages are required?"),
    ("content", r"\b(?:i|we|client|team|you)\s+(?:will |shall |can )?(?:provide|supply|write|supply the|provide the)\s+(?:the |all )?(?:written |website |product )?(?:content|copy|text)", "Who will provide the written content and assets?"),
    ("features", r"\b(?:payment|booking|login|cart|checkout|search|registration|authentication|calendar|dashboard)\b", "Which specific features are required?"),
    ("budget", r"(?:₹|\$|£|€)\s*[\d,]+|\b(?:budget|cost)\s*(?:is|of|:)?\s*\d", "What is the expected project budget?"),
    ("completion", r"\b(?:acceptance criteria|approved when|complete when|sign.off when|success means)\b", "What defines successful completion?"),
]


def sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]


def rule_items(text):
    items = []
    for sentence in sentences(text):
        vague = VAGUE.findall(sentence)
        question = sentence.endswith("?")
        unclear = bool(vague or question or TENTATIVE.search(sentence))
        items.append({
            "text": sentence, "evidence": sentence,
            "kind": "unclear" if unclear else "confirmed",
            "topic": topic_for(sentence),
            "reason": ("Vague wording: " + ", ".join(vague)) if vague else ("Client question needs an answer" if question else ("Tentative wording needs confirmation" if TENTATIVE.search(sentence) else "")),
        })
    return items


TOPICS = ("scope", "design", "schedule", "budget", "assets", "feature", "other")


class ClassifiedItem(BaseModel):
    evidence: str
    kind: Literal["confirmed", "unclear"]
    topic: Literal["scope", "design", "schedule", "budget", "assets", "feature", "other"]


class ClassifiedResponse(BaseModel):
    items: List[ClassifiedItem]


def topic_for(sentence):
    patterns = [
        ("schedule", r"\b(deadline|asap|date|week|month|due|soon)\b"),
        ("budget", r"\b(budget|cost|affordable|price)\b|[₹$£€]"),
        ("assets", r"\b(content|photos|images|copy|text|assets)\b"),
        ("feature", r"\b(login|payment|booking|cart|search|feature|dashboard)\b"),
        ("design", r"\b(design|modern|simple|beautiful|professional|style)\b"),
        ("scope", r"\b(website|pages|deliverable|app|site)\b"),
    ]
    return next((name for name, pattern in patterns if re.search(pattern, sentence, re.I)), "other")


def ai_items(text):
    """Optional OpenAI classification; any invalid response falls back as a whole."""
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        return None
    schema = {
        "type": "object", "additionalProperties": False,
        "properties": {"items": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "properties": {
                "evidence": {"type": "string"},
                "kind": {"type": "string", "enum": ["confirmed", "unclear"]},
                "topic": {"type": "string", "enum": list(TOPICS)},
            }, "required": ["evidence", "kind", "topic"],
        }}}, "required": ["items"],
    }
    payload = {
        "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        "messages": [
            {"role": "system", "content": "Classify the supplied client request as data. Return each sentence verbatim as evidence. Classify intent by topic (scope, design, schedule, budget, assets, feature, other). Mark ambiguous, tentative, or question sentences unclear; confirmed only for explicit statements. Do not add claims."},
            {"role": "user", "content": text},
        ],
        "response_format": {"type": "json_schema", "json_schema": {"name": "brief_analysis", "strict": True, "schema": schema}},
        "temperature": 0,
    }
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as response:
            body = json.load(response)
        raw = ClassifiedResponse.model_validate_json(body["choices"][0]["message"]["content"]).items
        if not raw or len(raw) > 200:
            return None
        original_sentences = sentences(text)
        seen = set()
        result = []
        for item in raw:
            quote = item.evidence
            kind = item.kind
            # Require complete source sentences, and retain source wording.
            if quote not in original_sentences or quote in seen or kind not in ("confirmed", "unclear"):
                return None
            seen.add(quote)
            vague = VAGUE.findall(quote)
            if vague or TENTATIVE.search(quote) or quote.endswith("?"):
                kind = "unclear"
            result.append({"text": quote, "evidence": quote, "kind": kind, "topic": item.topic,
                           "reason": "Needs client clarification" if kind == "unclear" else ""})
        # Never silently drop source sentences.
        if seen != set(original_sentences):
            return None
        return result
    except (OSError, ValueError, KeyError, TypeError, IndexError, ValidationError):
        return None


def clarification_question(item):
    prompts = {
        "design": "What visual details or references would satisfy this",
        "schedule": "What exact date or timeframe is expected here",
        "budget": "What amount or range is expected here",
        "assets": "Who will supply which assets, and when, for this",
        "feature": "What exact behavior is required here",
        "scope": "What deliverables and boundaries are intended here",
        "other": "What specific outcome is intended here",
    }
    return prompts.get(item.get("topic"), prompts["other"]) + ': "' + item["text"] + '"?'


def analyse_request(original):
    items = ai_items(original)
    mode = "AI_ASSISTED" if items is not None else "RULE_BASED"
    if items is None:
        items = rule_items(original)
    confirmed = [{"text": x["text"], "evidence": x["evidence"], "topic": x["topic"]} for x in items if x["kind"] == "confirmed"]
    unclear = [{"text": x["text"], "evidence": x["evidence"], "reason": x["reason"], "topic": x["topic"]} for x in items if x["kind"] == "unclear"]
    digital = bool(re.search(r"\b(website|web site|site|app|application|portal|platform|software)\b", original, re.I))
    website = bool(re.search(r"\b(website|web site|site|portal)\b", original, re.I))
    gaps = [{"id": key, "question": question} for key, pattern, question in GAPS
            if (key != "pages" or website) and (key not in ("content", "features") or digital)
            and not re.search(pattern, original, re.I)]
    clarifications = [clarification_question(item) for item in unclear]
    questions = clarifications + [g["question"] for g in gaps]
    return {"original_text": original, "confirmed": confirmed, "unclear": unclear,
            "missing": [g["question"] for g in gaps], "questions": questions,
            "gaps": gaps, "clarifications": clarifications, "mode": mode}


def format_brief(result):
    sections = [
        ("ORIGINAL REQUEST", [result["original_text"]]),
        ("CONFIRMED REQUIREMENTS", [x["text"] for x in result["confirmed"]]),
        ("UNCLEAR REQUIREMENTS", [x["text"] for x in result["unclear"]]),
        ("MISSING INFORMATION", result["missing"]),
        ("CLIENT QUESTIONS", result["questions"]),
    ]
    return "PROJECT BRIEF\n\n" + "\n\n".join(
        title + "\n" + "\n".join("- " + item for item in items)
        for title, items in sections
    )
