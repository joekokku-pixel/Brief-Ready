import { useEffect, useState } from "react";
import { EXAMPLE, questionsFor, baseBrief, currentBrief, tasksFor, emptyProject, loadProject, shareUrl, readShare } from "./project";
import "./App.css";
import "./NavyTheme.css";
import BriefReadyHero from "./BriefReadyHero";
import { FeatureTiles, Creators } from "./StudioDetails";
import { goToSection } from "./cover";

const API = (import.meta.env.VITE_API_URL || (import.meta.env.DEV
  ? `${window.location.protocol}//${window.location.hostname}:8000` : "")).replace(/\/$/, "");
const TABS = [["overview", "Overview"], ["evidence", "Evidence ledger"], ["questions", "Refine brief"],
  ["brief", "Project brief"], ["checklist", "Checklist"]];

async function post(path, text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(API + path, { method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    if (!response.ok) throw new Error("The service could not complete the request.");
    return response;
  } catch (error) {
    if (error instanceof TypeError) throw new Error(import.meta.env.DEV
      ? "The local BriefReady service is unavailable. Start the backend on port 8000 and try again."
      : "The BriefReady service is unavailable. Please try again shortly.", { cause: error });
    throw error;
  } finally { clearTimeout(timer); }
}

function Brand() {
  return <a className="brand" href={window.location.pathname}><span className="brand-mark">B.</span><span>briefready<span className="brand-dot">.</span></span></a>;
}

function ClientView({ data }) {
  return <div className="app"><header className="topbar"><Brand /><span className="edition">CLIENT EDITION</span></header>
    <main className="client-view">
      <p className="eyebrow">Shared project document</p>
      <h1>Project brief<span className="brand-dot">.</span></h1>
      {data.invalid ? <p role="alert">This share link is invalid or incomplete. Ask the sender for a new link.</p> :
        <><p className="muted">A snapshot shared for your review.</p>
          <article className="paper"><pre className="brief-text">{data.brief}</pre></article>
          {data.tasks.length > 0 && <article className="paper"><h2>Deliverables checklist</h2>
            {data.tasks.map((t, i) => <div className="task" key={i}><span aria-label={t.done ? "Complete" : "Open"}>{t.done ? "✓" : "○"}</span>{t.text}</div>)}
          </article>}</>}
      <button className="outline-button" onClick={() => window.print()}>Print view</button>
    </main></div>;
}

function QuestionEditor({ question, answer, onSave }) {
  const [value, setValue] = useState(answer || "");
  return <form className="question-card" onSubmit={e => { e.preventDefault(); onSave(question.id, value.trim()); }}>
    <label htmlFor={question.id}>{question.question}</label>
    <textarea id={question.id} rows={2} value={value} maxLength={1000}
      onChange={e => setValue(e.target.value)} placeholder="Record the client's answer…" />
    <div className="row"><button className="outline-button" disabled={!value.trim() || value.trim() === (answer || "")}>Save answer</button>
      {answer && <><span className="saved">Saved</span><button type="button" className="text-button" onClick={() => onSave(question.id, "")}>Remove</button></>}
    </div>
  </form>;
}

function ResultCard({ title, type, items }) {
  return <article className="result-card"><div className="card-heading"><span className={"pill " + type}>{type}</span><span className="count">{items.length}</span></div>
    <h3>{title}</h3>
    {items.length ? items.map((item, i) => <div className="result-item" key={i}><span className="item-bullet">—</span>{item.text}</div>) :
      <p className="muted">Nothing identified in this category.</p>}</article>;
}

function Workspace() {
  const [project, setProject] = useState(() => loadProject(window.localStorage));
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [newTask, setNewTask] = useState("");
  const [share, setShare] = useState("");
  const result = project.result;
  const questions = questionsFor(result);
  const tasks = tasksFor(project);
  const brief = currentBrief(project);
  const answered = questions.filter(q => (project.answers[q.id] || "").trim()).length;

  useEffect(() => {
    try { window.localStorage.setItem("br-project-v2", JSON.stringify(project)); }
    catch {
      const timer = setTimeout(() => setError("Local storage is unavailable. Keep this tab open and export your work."), 0);
      return () => clearTimeout(timer);
    }
  }, [project]);

  function update(fn) {
    setProject(fn);
    setShare("");
    setNotice("");
  }

  async function analyse() {
    setError(""); setNotice("");
    const text = project.request.trim();
    if (!text) { setError("Paste a client request first."); return; }
    if (text.length > 10000) { setError("The request must be 10,000 characters or fewer."); return; }
    if (result && text === result.original_text) { setNotice("This request is already analysed."); goToSection("results"); return; }
    if (result && !window.confirm("Replace the current analysis and refinements with this request?")) return;
    setLoading(true);
    try {
      const response = await post("/analyse", text);
      const data = await response.json();
      if (data.error || !Array.isArray(data.confirmed) || !Array.isArray(data.unclear) || !Array.isArray(data.missing))
        throw new Error(data.error || "Unexpected analysis response.");
      update(() => ({ ...emptyProject(), request: text, result: data, base: baseBrief(data) }));
      requestAnimationFrame(() => goToSection("results"));
      setNotice("Analysis ready. Review the report and refine open questions.");
    } catch (e) { setError(e.name === "AbortError" ? "Analysis timed out. Please try again." : "Could not analyse the request. " + e.message); }
    finally { setLoading(false); }
  }

  function clear() {
    if (!window.confirm("Clear this workspace and its saved refinements?")) return;
    update(() => emptyProject()); setNewTask(""); setError("");
  }

  function saveAnswer(id, value) {
    update(p => ({ ...p, answers: { ...p.answers, [id]: value },
      done: { ...p.done, ["answer-" + id]: false } }));
    setNotice(value ? "Answer saved. The brief and checklist have been updated." : "Answer removed.");
  }

  function addTask(e) {
    e.preventDefault();
    if (!newTask.trim()) return;
    const task = { id: "manual-" + crypto.randomUUID(), text: newTask.trim() };
    update(p => ({ ...p, manualTasks: [...p.manualTasks, task] }));
    setNewTask("");
  }

  async function download(format) {
    setExporting(format); setError(""); setNotice("");
    try {
      const response = await post("/export/" + format, brief);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url; link.download = "briefready-brief." + format;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(format.toUpperCase() + " download prepared.");
    } catch (e) { setError("Export failed. Check the connection and try again. " + e.message); }
    finally { setExporting(""); }
  }

  async function copy(value) {
    try { await navigator.clipboard.writeText(value); setNotice("Copied to clipboard."); }
    catch { setError("Clipboard unavailable. Select and copy the text manually."); }
  }

  function createShare() {
    setError(""); setNotice("");
    try { setShare(shareUrl(brief, tasks, window.location)); }
    catch (e) { setError(e.message); }
  }

  return <div className="app">
    <header className="topbar"><Brand /><div className="top-right"><a className="workspace-link" href="#workspace"><span className="status-dot" /> Workspace</a><span className="edition">BRIEF STUDIO / 03</span></div></header>
    <main>
      <BriefReadyHero />
      <section className="workspace" id="workspace" tabIndex={-1}>
        <div className="section-heading"><div><p className="eyebrow">Your workspace</p><h2>Start with the original request.</h2></div><span className="step-label">STEP 01 / INPUT</span></div>
        <FeatureTiles hasResult={!!result} />
        <div className="input-card"><div className="input-top"><label htmlFor="request">Client request</label><span>{project.request.length} / 10,000</span></div>
          <textarea id="request" rows={5} maxLength={10000} value={project.request} disabled={loading}
            onChange={e => update(p => ({ ...p, request: e.target.value }))} placeholder="Paste the client's message here…" />
          <div className="input-footer"><div className="input-actions">
            <button className="text-button" disabled={loading} onClick={() => update(p => ({ ...p, request: EXAMPLE }))}>↳ Use example</button>
            <button className="text-button" disabled={loading} onClick={clear}>Clear</button></div>
            <button className="primary-button" disabled={loading} onClick={analyse}>{loading ? "Analysing…" : "Analyse request"} <span>↗</span></button>
          </div>
        </div>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message" role="status">{notice}</p>}
        {result && <section className="results" id="results" tabIndex={-1}>
          <div className="results-heading"><div><p className="eyebrow">Analysis complete / {result.mode === "AI_ASSISTED" ? "AI assisted" : "Rule based"}</p>
            <h2>Your clarity report.</h2><p className="muted">Confirmed items reflect the request. Review the evidence and resolve questions before sharing.</p></div>
            <button className="outline-button" onClick={() => copy(brief)}>Copy brief</button></div>
          {project.request.trim() !== result.original_text && <p className="message">The input has changed. Analyse it to replace the current report.</p>}
          <div className="stats">
            {[["Confirmed", result.confirmed.length], ["Unclear", result.unclear.length], ["Open questions", questions.length - answered], ["Answers saved", answered]].map(([label, n]) =>
              <div className="stat" key={label}><strong>{n}</strong><span>{label}</span></div>)}
          </div>
          <nav className="tabs" aria-label="Jump to report section">
            {TABS.map(([id, label]) => <a className="tab" key={id} href={"#report-" + id}>{label}</a>)}
          </nav>
          <section id="report-overview" className="report-section">
            <div className="result-grid">
              <ResultCard title="Confirmed requirements" type="confirmed" items={result.confirmed} />
              <ResultCard title="Unclear requirements" type="unclear" items={result.unclear} />
              <ResultCard title="Missing information" type="missing" items={result.missing.map(text => ({ text }))} />
            </div>
          </section>
          <section id="report-evidence" className="panel report-section"><h3>Evidence ledger</h3><p className="muted">Quotes come directly from the original request.</p>
            {[...result.confirmed.map(x => ({ ...x, type: "confirmed" })), ...result.unclear.map(x => ({ ...x, type: "unclear" }))].map((x, i) =>
              <div className="evidence-item" key={i}><span className={"pill " + x.type}>{x.type}</span><blockquote>{x.evidence}</blockquote>{x.reason && <p className="muted">{x.reason}</p>}</div>)}
          </section>
          <section id="report-questions" tabIndex={-1} className="panel report-section"><h3>Refine with the client</h3><p className="muted">Save each answer to update the brief and checklist.</p>
            {questions.length ? questions.map(q => <QuestionEditor key={q.id + ":" + (project.answers[q.id] || "")} question={q} answer={project.answers[q.id]}
              onSave={saveAnswer} />) : <p>No open questions identified.</p>}
          </section>
          <section id="report-brief" className="panel report-section"><h3>Project brief</h3>
            <p className="muted">Edit the core draft below. Saved answers and open questions are added automatically.</p>
            <label className="field-label" htmlFor="base">Core draft</label>
            <textarea id="base" className="brief-editor" rows={10} maxLength={30000} value={project.base} onChange={e => update(p => ({ ...p, base: e.target.value }))} />
            <h4>Current document preview</h4><pre className="brief-text preview">{brief}</pre>
          </section>
          <section id="report-checklist" className="panel report-section"><h3>Deliverables checklist</h3>
            <p className="muted">{tasks.filter(t => t.done).length} of {tasks.length} completed. Answers appear here when saved.</p>
            {tasks.map(t => <label className="task" key={t.id}><input type="checkbox" checked={t.done}
              onChange={() => update(p => ({ ...p, done: { ...p.done, [t.id]: !t.done } }))} />
              <span className={t.done ? "task-done" : ""}>{t.text} <small>{t.source}</small></span></label>)}
            <form className="add-task" onSubmit={addTask}><input aria-label="New checklist item" value={newTask} maxLength={1000}
              onChange={e => setNewTask(e.target.value)} placeholder="Add a manual checklist item…" /><button className="outline-button">Add</button></form>
          </section>
          <div id="report-export" tabIndex={-1} className="export-panel"><div><p className="eyebrow">Deliver the brief</p><h3>Export & share</h3>
            <p className="muted">Download the current document or create a client view of this snapshot.</p></div>
            <div className="export-actions"><button className="outline-button" disabled={!!exporting || !brief.trim()} onClick={() => download("pdf")}>{exporting === "pdf" ? "Preparing…" : "PDF"}</button>
              <button className="outline-button" disabled={!!exporting || !brief.trim()} onClick={() => download("docx")}>{exporting === "docx" ? "Preparing…" : "DOCX"}</button>
              <button className="primary-button" onClick={createShare}>Create share link ↗</button></div>
            {share && <div className="share-box"><p>Anyone with this link can read this snapshot, including the checklist. Changes require a new link.</p>
              <input aria-label="Client share link" readOnly value={share} onFocus={e => e.target.select()} />
              <div className="row"><button className="outline-button" onClick={() => copy(share)}>Copy link</button>
                <a className="outline-button" href={share} target="_blank" rel="noreferrer">Preview client view ↗</a></div></div>}
          </div>
        </section>}
      </section>
      <Creators />
    </main>
    <footer><span className="brand"><span className="brand-mark">B.</span> briefready.</span><span>Built for better project conversations.</span><span>BRIEF STUDIO / 03</span></footer>
  </div>;
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const share = readShare(hash);
  return share ? <ClientView data={share} /> : <Workspace />;
}
