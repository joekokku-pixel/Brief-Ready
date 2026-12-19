# BriefReady

BriefReady turns a client request into a reviewable project brief. It identifies explicit statements, flags ambiguity and missing details, records client answers, and produces a checklist and shareable document.

## Round 3 improvements

1. **Hybrid analysis:** An optional OpenAI structured response classifies source sentences by intent and topic. Pydantic validates the response; the backend accepts only complete sentences found in the input and forces known vague or tentative wording into the unclear category. If the provider is unavailable, the response is invalid, or no key is configured, deterministic rules take over. The report shows the mode used. Gap detection is heuristic and does not replace client review.
2. **Interactive refinement:** Use the report links to jump between sections on the same page. Save or remove answers in the Refine brief section. The current document and checklist update immediately. Checklist progress, draft edits and answers persist in browser storage. The core draft is editable; clarifications and open questions are appended automatically.
3. **Export and sharing:** Download the current brief as PDF or DOCX. Create a link to a standalone client view containing a snapshot of the brief and checklist. Links encode the snapshot in the URL fragment; anyone with the link can read it. Changes require a new link. Very long briefs must be exported instead. There is no server account, live collaboration, or revocation for snapshot links.

## Run locally

Requirements: Python 3.11 and Node.js 22.13 or newer.

In one terminal:

```sh
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. The development frontend defaults to `http://localhost:8000`. Set `VITE_API_URL` in `frontend/.env.local` to override it. Without a key, analysis runs in rule based mode. To enable AI, set `OPENAI_API_KEY` in the backend environment and optionally `OPENAI_MODEL` (default `gpt-4o-mini`). Requests are sent to OpenAI when the key is configured. Do not put the key in frontend variables. The model must support structured outputs on Chat Completions. Provider errors fall back after the configured 12 second timeout.

## Architecture

- `frontend/src/App.jsx`: workspace, refinement, export controls and client view.
- `frontend/src/project.js`: document and checklist derivation, local storage migration and share snapshot encoding.
- `backend/main.py`: FastAPI routes. Existing `/`, `/health`, `/analyse` and `/generate-brief` remain available. `/export/pdf` and `/export/docx` accept a JSON object with a `text` field.
- `backend/analysis_engine.py`: sentence extraction, optional model classification, validation and rule based fallback.
- `backend/exports.py`: PDF and DOCX generation in memory.

The client view is a read only snapshot rendered by the frontend. A link created on localhost only works on that machine; create links from the deployed frontend for clients. Avoid sharing confidential content through a link. The PDF uses standard fonts and converts the rupee sign to INR; complex scripts may require a font enhancement. DOCX retains Unicode text.

## Checks

```sh
cd backend
pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```

```sh
cd frontend
npm test
npm run lint
npm run build
```

Backend tests cover validation, rule analysis, mocked successful and failed AI responses, existing routes and generated file formats. Frontend tests cover refinement, checklist derivation, Unicode share links and migration. The live AI provider requires a configured key and a separate real request to verify. See [submission checklist](SUBMISSION_CHECKLIST.md) for deployment checks and remaining work.

## Deployment

The production frontend is served by FastAPI from `backend/site` and uses the same origin for requests. Rebuild the committed site after frontend changes with `npm run build:server` from `frontend`. For Render, use root directory `backend`, build command `pip install -r requirements.txt`, and start command `uvicorn main:app --host 0.0.0.0 --port $PORT`. Configure the optional AI environment variables on the backend service. A separately hosted frontend can set `VITE_API_URL` to the backend URL before building.

## Roadmap

- Add persistent, revocable links and a client approval workflow.
- Expand evidence extraction and evaluate classifications against a larger set of real requests.
- Add document fonts for more scripts and broaden browser automation coverage.
# Cover artwork

The opening statue is adapted from the Metropolitan Museum of Art's public domain image of [Marble statue of Tyche-Fortuna](https://www.metmuseum.org/art/collection/search/255111). The decorative typeface is UnifrakturMaguntia; its license is in `frontend/public/briefready-font-license.txt`.
