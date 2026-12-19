from fastapi import FastAPI, HTTPException
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from analysis_engine import analyse_request, format_brief
from exports import make_pdf, make_docx

app = FastAPI(title="BriefReady API")
SITE = Path(__file__).resolve().parent / "site"
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class RequestInput(BaseModel):
    text: str


@app.get("/")
def home():
    if (SITE / "index.html").is_file():
        return FileResponse(SITE / "index.html")
    return {"message": "BriefReady API is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


def validate_request(text):
    original = text.strip()
    if not original:
        return None, "Please enter a project request."
    if len(original) > 10000:
        return None, "Request is too long."
    return original, None


@app.post("/analyse")
def analyse(data: RequestInput):
    original, error = validate_request(data.text)
    if error:
        return {"error": error}
    return analyse_request(original)


@app.post("/generate-brief")
def generate_brief(data: RequestInput):
    original, error = validate_request(data.text)
    if error:
        return {"error": error}
    result = analyse_request(original)
    return {**result, "brief": format_brief(result)}


@app.post("/export/{format_name}")
def export_brief(format_name: str, data: RequestInput):
    if format_name not in ("pdf", "docx"):
        raise HTTPException(status_code=404, detail="Unknown export format.")
    if not data.text.strip() or len(data.text) > 50000:
        raise HTTPException(status_code=400, detail="Brief must contain 1 to 50000 characters.")
    content = make_pdf(data.text) if format_name == "pdf" else make_docx(data.text)
    media = "application/pdf" if format_name == "pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return Response(content, media_type=media,
                    headers={"Content-Disposition": f'attachment; filename="briefready-brief.{format_name}"'})


# Register after the API routes so the web app and API share one public URL.
if SITE.is_dir():
    app.mount("/", StaticFiles(directory=SITE, html=True), name="site")
