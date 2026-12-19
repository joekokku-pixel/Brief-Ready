export function wrapSlide(index, count) {
  return ((index % count) + count) % count;
}

export function coverAction(index, hasResult) {
  if (index === 1 && hasResult) return { label: "Refine brief", target: "report-questions" };
  if (index === 2 && hasResult) return { label: "Export & share", target: "report-export" };
  return { label: index === 0 ? "Analyse request" : "Analyse request first", target: "request" };
}

export function goToSection(id) {
  const element = document.getElementById(id);
  if (!element) return false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
  return true;
}
