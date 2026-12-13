

import { useEffect, useState } from "react";
import "./App.css";

const example =
  "Build a modern website for my clothing business. It should have a simple design and be completed ASAP. I will provide the product photos.";

export default function App() {
  const [request, setRequest] = useState(
    () => localStorage.getItem("br-request") || ""
  );

  const [result, setResult] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("br-result")) || null;
    } catch {
      return null;
    }
  });

  const [brief, setBrief] = useState(
    () => localStorage.getItem("br-brief") || ""
  );

  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("br-request", request);
  }, [request]);

  useEffect(() => {
    localStorage.setItem("br-result", JSON.stringify(result));
  }, [result]);

  useEffect(() => {
    localStorage.setItem("br-brief", brief);
  }, [brief]);

  async function analyse() {
    if (!request.trim()) {
      alert("Please paste a client request first.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/analyse",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            text: request
          })
        }
      );

      if (!response.ok) {
        throw new Error("Backend analysis failed.");
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setResult(data);

      const draft = `PROJECT BRIEF

PROJECT OVERVIEW
${request}

CONFIRMED REQUIREMENTS
${data.confirmed.map(x => "- " + x.text).join("\n") || "None identified"}

UNCLEAR REQUIREMENTS
${data.unclear.map(x => "- " + x.text).join("\n") || "None identified"}

MISSING INFORMATION
${data.missing.map(x => "- " + x).join("\n") || "No obvious gaps identified"}

CLIENT QUESTIONS
${data.questions.map((x, i) => `${i + 1}. ${x}`).join("\n")}

UNCONFIRMED DETAILS
All unclear or missing items must be confirmed with the client.`;

      setBrief(draft);

      setTasks(
        data.confirmed.map((item, i) => ({
          id: i,
          text: item.text,
          done: false
        }))
      );

      setActiveTab("overview");

    } catch (error) {
      console.error("Analysis error:", error);

      alert(
        "Could not connect to BriefReady. Make sure your backend is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  }

  function addTask() {
    if (!newTask.trim()) return;

    setTasks(prev => [
      ...prev,
      {
        id: Date.now(),
        text: newTask.trim(),
        done: false
      }
    ]);

    setNewTask("");
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(
        "Copy was unavailable. Please select and copy the text manually."
      );
    }
  }

  function clearAll() {
    if (!window.confirm("Clear your current project?")) return;

    setRequest("");
    setResult(null);
    setBrief("");
    setTasks([]);

    localStorage.removeItem("br-request");
    localStorage.removeItem("br-result");
    localStorage.removeItem("br-brief");
  }

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-mark">B.</span>
          <span>
            briefready<span className="brand-dot">.</span>
          </span>
        </a>

        <div className="top-right">
          <span className="status-dot"></span>
          Local workspace
          <span className="version">BETA · 01</span>
        </div>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">PROJECT CLARITY, REDEFINED</p>

          <h1>
            From vague ideas
            <br />
            to <em>clear direction.</em>
          </h1>

          <p className="hero-description">
            Turn scattered client requests into structured,
            verifiable project briefs. Know what's confirmed,
            what's unclear, and what still needs an answer.
          </p>

          <div className="hero-line">
            <span>01 — Understand</span>
            <span>02 — Verify</span>
            <span>03 — Clarify</span>
          </div>
        </section>

        <section className="workspace">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR WORKSPACE</p>
              <h2>Start with the original request.</h2>
            </div>

            <span className="step-label">STEP 01 / INPUT</span>
          </div>

          <div className="input-card">
            <div className="input-top">
              <label htmlFor="request">CLIENT REQUEST</label>
              <span>{request.length} characters</span>
            </div>

            <textarea
              id="request"
              value={request}
              onChange={e => setRequest(e.target.value)}
              placeholder="Paste the client's message here..."
              rows={7}
            />

            <div className="input-footer">
              <div className="input-actions">
                <button
                  className="text-button"
                  onClick={() => setRequest(example)}
                >
                  ↳ Use example
                </button>

                <button
                  className="text-button"
                  onClick={clearAll}
                >
                  Clear
                </button>
              </div>

              <button
                className="primary-button"
                onClick={analyse}
                disabled={loading}
              >
                {loading ? "Analysing..." : "Analyse request"}
                <span>{loading ? "..." : "↗"}</span>
              </button>
            </div>
          </div>

          {result && (
            <section className="results" id="results">
              <div className="results-heading">
                <div>
                  <p className="eyebrow">
                    ANALYSIS COMPLETE · {result.mode || "DEMO"} MODE
                  </p>

                  <h2>Your clarity report.</h2>

                  <p className="muted">
                    A first-pass analysis of the supplied request.
                    Review every item with the client before approval.
                  </p>
                </div>

                <button
                  className="outline-button"
                  onClick={() => copyText(brief)}
                >
                  {copied ? "Copied ✓" : "Copy full brief"}
                </button>
              </div>

              <div className="stats">
                <div className="stat">
                  <strong>{result.confirmed.length}</strong>
                  <span>Confirmed</span>
                </div>

                <div className="stat">
                  <strong>{result.unclear.length}</strong>
                  <span>Unclear</span>
                </div>

                <div className="stat">
                  <strong>{result.missing.length}</strong>
                  <span>Missing</span>
                </div>

                <div className="stat">
                  <strong>{result.questions.length}</strong>
                  <span>Questions</span>
                </div>
              </div>

              <nav className="tabs">
                {[
                  ["overview", "Overview"],
                  ["evidence", "Evidence ledger"],
                  ["questions", "Client questions"],
                  ["brief", "Project brief"],
                  ["checklist", "Checklist"]
                ].map(([id, label]) => (
                  <button
                    key={id}
                    className={
                      activeTab === id ? "tab active" : "tab"
                    }
                    onClick={() => setActiveTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </nav>

              {activeTab === "overview" && (
                <div className="result-grid">
                  <ResultCard
                    title="Confirmed requirements"
                    count={result.confirmed.length}
                    type="confirmed"
                    items={result.confirmed}
                  />

                  <ResultCard
                    title="Unclear requirements"
                    count={result.unclear.length}
                    type="unclear"
                    items={result.unclear}
                  />

                  <ResultCard
                    title="Missing information"
                    count={result.missing.length}
                    type="missing"
                    items={result.missing.map(x => ({
                      text: x
                    }))}
                  />
                </div>
              )}

              {activeTab === "evidence" && (
                <div className="panel">
                  <h3>Evidence ledger</h3>

                  <p className="muted">
                    Each listed quote is copied directly from
                    the original request. Unclear wording is
                    not treated as approval.
                  </p>

                  {[
                    ...result.confirmed.map(x => ({
                      ...x,
                      type: "confirmed"
                    })),

                    ...result.unclear.map(x => ({
                      ...x,
                      type: "unclear"
                    }))
                  ].map((item, i) => (
                    <div className="evidence-item" key={i}>
                      <span className={`pill ${item.type}`}>
                        {item.type === "confirmed"
                          ? "Confirmed"
                          : "Unclear"}
                      </span>

                      <blockquote>
                        "{item.evidence}"
                      </blockquote>

                      {item.reason && (
                        <p className="muted">{item.reason}</p>
                      )}
                    </div>
                  ))}

                  {!result.confirmed.length &&
                    !result.unclear.length && (
                      <p>No evidence items identified.</p>
                    )}
                </div>
              )}

              {activeTab === "questions" && (
                <div className="panel">
                  <h3>Questions for the client</h3>

                  <p className="muted">
                    Resolve these decisions before treating
                    the brief as final.
                  </p>

                  {result.questions.map((q, i) => (
                    <div className="question-item" key={i}>
                      <span>
                        {String(i + 1).padStart(2, "0")}
                      </span>

                      <p>{q}</p>
                    </div>
                  ))}

                  {!result.questions.length && (
                    <p>No questions generated.</p>
                  )}
                </div>
              )}

              {activeTab === "brief" && (
                <div className="panel">
                  <div className="panel-title">
                    <div>
                      <h3>Editable project brief</h3>
                      <p className="muted">
                        Edit this draft before sharing it.
                      </p>
                    </div>

                    <button
                      className="outline-button"
                      onClick={() => copyText(brief)}
                    >
                      {copied ? "Copied ✓" : "Copy brief"}
                    </button>
                  </div>

                  <textarea
                    className="brief-editor"
                    value={brief}
                    onChange={e => setBrief(e.target.value)}
                    rows={20}
                  />
                </div>
              )}

              {activeTab === "checklist" && (
                <div className="panel">
                  <h3>Deliverables checklist</h3>

                  <p className="muted">
                    Based on requirements classified as confirmed.
                    Manually added items are marked separately.
                  </p>

                  <div className="task-list">
                    {tasks.map(task => (
                      <label className="task" key={task.id}>
                        <input
                          type="checkbox"
                          checked={task.done}
                          onChange={() =>
                            setTasks(prev =>
                              prev.map(t =>
                                t.id === task.id
                                  ? { ...t, done: !t.done }
                                  : t
                              )
                            )
                          }
                        />

                        <span
                          className={
                            task.done ? "task-done" : ""
                          }
                        >
                          {task.text}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div className="add-task">
                    <input
                      value={newTask}
                      onChange={e => setNewTask(e.target.value)}
                      onKeyDown={e =>
                        e.key === "Enter" && addTask()
                      }
                      placeholder="Add a manual checklist item..."
                    />

                    <button
                      className="outline-button"
                      onClick={addTask}
                    >
                      Add +
                    </button>
                  </div>

                  <p className="muted small">
                    {tasks.filter(t => t.done).length} of{" "}
                    {tasks.length} completed
                  </p>
                </div>
              )}
            </section>
          )}
        </section>

        <section className="principle">
          <p className="eyebrow">THE BRIEFREADY PRINCIPLE</p>

          <h2>
            Confidence is not evidence.
            <br />
            <em>Clarity needs confirmation.</em>
          </h2>

          <p>
            An assumption should never silently become a requirement.
            Every unclear detail deserves a question, not a guess.
          </p>
        </section>
      </main>

      <footer>
        <span className="brand">
          <span className="brand-mark">B.</span> briefready.
        </span>

        <span>Built for better project conversations.</span>
        <span>DEMO VERSION · 2026</span>
      </footer>
    </div>
  );
}

function ResultCard({ title, count, type, items }) {
  return (
    <div className="result-card">
      <div className="card-heading">
        <span className={`pill ${type}`}>{type}</span>
        <span className="count">{count}</span>
      </div>

      <h3>{title}</h3>

      {items.length ? (
        items.map((item, i) => (
          <div className="result-item" key={i}>
            <span className="item-bullet">—</span>
            <span>{item.text}</span>
          </div>
        ))
      ) : (
        <p className="muted">
          Nothing identified in this category.
        </p>
      )}
    </div>
  );
}


