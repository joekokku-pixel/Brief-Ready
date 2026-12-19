import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wrapSlide, coverAction } from "../src/cover.js";

test("workflow slides wrap in either direction", () => {
  assert.equal(wrapSlide(-1, 3), 2);
  assert.equal(wrapSlide(3, 3), 0);
  assert.equal(wrapSlide(1, 3), 1);
});

test("cover actions lead to available sections", () => {
  assert.equal(coverAction(0, false).target, "request");
  assert.equal(coverAction(1, false).target, "request");
  assert.equal(coverAction(2, false).target, "request");
  assert.equal(coverAction(1, true).target, "report-questions");
  assert.equal(coverAction(2, true).target, "report-export");
});

test("cover includes responsive and reduced motion styles", () => {
  const css = readFileSync(new URL("../src/CoverCarousel.css", import.meta.url), "utf8");
  assert.match(css, /max-width: 700px/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /transition: opacity \.16s linear/);
  assert.match(css, /focus-visible/);
});
