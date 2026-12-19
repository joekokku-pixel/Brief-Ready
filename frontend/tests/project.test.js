import test from "node:test";
import assert from "node:assert/strict";
import { emptyProject, baseBrief, currentBrief, questionsFor, tasksFor, shareUrl, readShare, loadProject } from "../src/project.js";

const result = {
  original_text: "Build a shop. Make it modern.",
  confirmed: [{ text: "Build a shop.", evidence: "Build a shop." }],
  unclear: [{ text: "Make it modern.", evidence: "Make it modern." }],
  missing: ["What is the budget?"], gaps: [{ id: "budget", question: "What is the budget?" }],
};
function project() { return { ...emptyProject(), result, base: baseBrief(result) }; }

test("saved answers update the brief and checklist; removal reopens the question", () => {
  const p = project();
  assert.equal(questionsFor(result).length, 2);
  p.answers["gap-budget"] = "Budget is ₹ 5000.";
  assert.match(currentBrief(p), /Budget is ₹ 5000/);
  assert.equal(tasksFor(p).length, 2);
  p.done["confirmed-0"] = true;
  assert.equal(tasksFor(p)[0].done, true);
  delete p.answers["gap-budget"];
  assert.equal(tasksFor(p).length, 1);
  assert.match(currentBrief(p), /What is the budget/);
});

test("share links round trip Unicode and reject invalid snapshots", () => {
  const link = shareUrl("Brief ₹ café", [{ text: "Review", done: true }], { origin: "https://example.com", pathname: "/" });
  const share = readShare(new URL(link).hash);
  assert.equal(share.brief, "Brief ₹ café");
  assert.equal(share.tasks[0].done, true);
  assert.equal(readShare("#share=bad").invalid, true);
  assert.equal(readShare("#other"), null);
});

test("legacy workspace is recovered", () => {
  const values = { "br-request": result.original_text, "br-result": JSON.stringify(result), "br-brief": "Edited draft" };
  const p = loadProject({ getItem: key => values[key] || null });
  assert.equal(p.base, "Edited draft");
  assert.equal(p.result.original_text, result.original_text);
});
