// Pure project transformations shared by the workspace and tests.
export const EXAMPLE = "Build a modern website for my clothing business. It should have a simple design and be completed ASAP. I will provide the product photos.";

export function questionsFor(result) {
  if (!result) return [];
  return [
    ...result.unclear.map((item, i) => ({
      id: "unclear-" + i, question: (result.clarifications && result.clarifications[i]) || ('Could you clarify: "' + item.text + '"?'),
    })),
    ...result.missing.map((question, i) => ({
      id: (result.gaps && result.gaps[i] ? "gap-" + result.gaps[i].id : "missing-" + i),
      question,
    })),
  ];
}

export function baseBrief(result) {
  if (!result) return "";
  return "PROJECT BRIEF\n\nPROJECT OVERVIEW\n" + result.original_text +
    "\n\nCONFIRMED REQUIREMENTS\n" +
    (result.confirmed.map(x => "- " + x.text).join("\n") || "- None identified");
}

export function currentBrief(project) {
  if (!project.result) return "";
  const questions = questionsFor(project.result);
  const answered = questions.filter(q => (project.answers[q.id] || "").trim());
  const pending = questions.filter(q => !(project.answers[q.id] || "").trim());
  return project.base.trim() + "\n\nCLIENT CLARIFICATIONS\n" +
    (answered.map(q => "- " + q.question + "\n  " + project.answers[q.id].trim()).join("\n") || "- None recorded") +
    "\n\nOPEN QUESTIONS\n" + (pending.map(q => "- " + q.question).join("\n") || "- None remaining");
}

export function tasksFor(project) {
  if (!project.result) return [];
  const tasks = project.result.confirmed.map((item, i) => ({
    id: "confirmed-" + i, text: item.text, source: "Requirement",
  }));
  for (const q of questionsFor(project.result)) {
    const answer = (project.answers[q.id] || "").trim();
    if (answer) tasks.push({ id: "answer-" + q.id, text: answer, source: "Client clarification" });
  }
  for (const task of project.manualTasks) tasks.push({ ...task, source: "Manual" });
  return tasks.map(t => ({ ...t, done: Boolean(project.done[t.id]) }));
}

export function emptyProject() {
  return { request: "", result: null, base: "", answers: {}, manualTasks: [], done: {} };
}

// Recognise the original generated draft exactly so edited drafts are preserved.
function legacyGeneratedBrief(request, result) {
  const lines = (items, fallback) => items.join("\n") || fallback;
  return "PROJECT BRIEF\n\nPROJECT OVERVIEW\n" + request +
    "\n\nCONFIRMED REQUIREMENTS\n" + lines(result.confirmed.map(x => "- " + x.text), "None identified") +
    "\n\nUNCLEAR REQUIREMENTS\n" + lines(result.unclear.map(x => "- " + x.text), "None identified") +
    "\n\nMISSING INFORMATION\n" + lines(result.missing.map(x => "- " + x), "No obvious gaps identified") +
    "\n\nCLIENT QUESTIONS\n" + (result.questions || []).map((x, i) => (i + 1) + ". " + x).join("\n") +
    "\n\nUNCONFIRMED DETAILS\nAll unclear or missing items must be confirmed with the client.";
}

function migrateBase(request, result, base) {
  if (!result || !Array.isArray(result.confirmed) || !Array.isArray(result.unclear) || !Array.isArray(result.missing)) return base;
  return base === legacyGeneratedBrief(request, result) ? baseBrief(result) : base;
}

export function loadProject(storage) {
  try {
    const saved = JSON.parse(storage.getItem("br-project-v2") || "null");
    if (saved && typeof saved.request === "string") {
      return { ...emptyProject(), ...saved, base: migrateBase(saved.request, saved.result, saved.base || "") };
    }
    const result = JSON.parse(storage.getItem("br-result") || "null");
    const request = storage.getItem("br-request") || "";
    if (!result || !Array.isArray(result.confirmed) || !Array.isArray(result.unclear) || !Array.isArray(result.missing)) {
      return { ...emptyProject(), request };
    }
    return { ...emptyProject(), request, result,
      base: migrateBase(request, result, storage.getItem("br-brief") || baseBrief(result)) };
  } catch {
    return emptyProject();
  }
}

export function shareUrl(brief, tasks, location) {
  const payload = JSON.stringify({ version: 1, brief, tasks: tasks.map(({ text, done }) => ({ text, done })) });
  const bytes = new TextEncoder().encode(payload);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (encoded.length > 24000) throw new Error("This brief is too long for a share link. Export it instead.");
  return location.origin + location.pathname + "#share=" + encoded;
}

export function readShare(hash) {
  if (!hash.startsWith("#share=")) return null;
  try {
    const encoded = hash.slice(7);
    if (!encoded || encoded.length > 24000) throw new Error();
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (data.version !== 1 || typeof data.brief !== "string" || !Array.isArray(data.tasks) ||
      !data.tasks.every(t => typeof t.text === "string" && typeof t.done === "boolean")) throw new Error();
    return data;
  } catch {
    return { invalid: true };
  }
}
