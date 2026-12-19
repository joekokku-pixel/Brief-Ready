import { useRef, useState } from "react";
import "./CoverCarousel.css";
import { wrapSlide, coverAction, goToSection } from "./cover";

const slides = [
  { title: "Analyse", description: "Find clear requirements in the original request.", letters: ["A", "N", "E", "S", "A"] },
  { title: "Refine", description: "Resolve open questions and shape the brief.", letters: ["R", "F", "I", "N", "R"] },
  { title: "Share", description: "Export the brief and share a client view.", letters: ["S", "H", "A", "E", "S"] },
];
const positions = [
  { x: "12%", y: "35%", size: "clamp(42px, 6vw, 88px)", depth: .7, rotation: "-18deg" },
  { x: "84%", y: "28%", size: "clamp(38px, 5vw, 76px)", depth: .8, rotation: "17deg" },
  { x: "23%", y: "68%", size: "clamp(35px, 4.6vw, 68px)", depth: 1.1, rotation: "13deg" },
  { x: "77%", y: "66%", size: "clamp(44px, 6vw, 90px)", depth: 1.35, rotation: "-15deg" },
  { x: "5%", y: "79%", size: "clamp(52px, 8vw, 118px)", depth: 1.8, rotation: "-22deg", soft: true },
];

export default function CoverCarousel({ hasResult }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const cover = useRef(null);
  const gesture = useRef(null);
  const action = coverAction(index, hasResult);

  function select(target, dir) {
    const next = wrapSlide(target, slides.length);
    if (next === index) return;
    setDirection(dir || (next > index ? 1 : -1));
    setIndex(next);
  }

  function step(dir) { select(index + dir, dir); }

  function onKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }
  }

  function onPointerDown(e) {
    if (!e.isPrimary || e.button !== 0 || e.target.closest("button, a")) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = cover.current.getBoundingClientRect();
    cover.current.style.setProperty("--pointer-x", ((e.clientX - rect.left) / rect.width - .5) * 18 + "px");
    cover.current.style.setProperty("--pointer-y", ((e.clientY - rect.top) / rect.height - .5) * 14 + "px");
  }

  function onPointerUp(e) {
    if (!gesture.current || gesture.current.id !== e.pointerId) return;
    const dx = e.clientX - gesture.current.x;
    const dy = e.clientY - gesture.current.y;
    gesture.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) step(dx < 0 ? 1 : -1);
  }

  function resetPointer() {
    gesture.current = null;
    cover.current?.style.setProperty("--pointer-x", "0px");
    cover.current?.style.setProperty("--pointer-y", "0px");
  }

  return <section className="cover-carousel" ref={cover} tabIndex={0} aria-label="BriefReady workflow carousel"
    aria-roledescription="carousel" onKeyDown={onKeyDown} onPointerDown={onPointerDown}
    onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={resetPointer}
    onPointerLeave={resetPointer} data-direction={direction > 0 ? "forward" : "backward"}>
    <div className="cover-top">
      <div>
        <p className="cover-kicker"><span /> BRIEFREADY / PROJECT STUDIO</p>
        <h1>From vague ideas to <em>clear direction.</em></h1>
      </div>
      <nav className="cover-steps" aria-label="Workflow slides">
        {slides.map((slide, i) => <button type="button" key={slide.title} aria-pressed={i === index}
          onClick={() => select(i)}>{slide.title}</button>)}
      </nav>
    </div>
    <div className="cover-stage" aria-hidden="true">
      {slides.map((slide, i) => <div className={"cover-scene" + (i === index ? " is-active" : "")} key={slide.title}>
        <span className="cover-word">{slide.title}</span>
        {positions.map((p, n) => <span className={"floating-letter" + (p.soft ? " is-soft" : "")} key={n}
          style={{ "--x": p.x, "--y": p.y, "--size": p.size, "--depth": p.depth, "--rotation": p.rotation }}>
          <span>{slide.letters[n]}</span>
        </span>)}
      </div>)}
      <div className="cover-monogram">
        <span className="monogram-r">R</span><span className="monogram-b">B</span>
      </div>
    </div>
    <div className="cover-bottom">
      <button type="button" className="cover-arrow" aria-label="Previous workflow slide" onClick={() => step(-1)}>←</button>
      <div className="cover-detail">
        <p className="cover-count">0{index + 1} / 0{slides.length}</p>
        <p className="cover-description" aria-live="polite" aria-atomic="true"><span className="cover-sr">{slides[index].title}: </span>{slides[index].description}</p>
      </div>
      <a className="cover-start" href={"#" + action.target} onClick={e => {
        if (goToSection(action.target)) e.preventDefault();
      }}>{action.label} <span aria-hidden="true">↓</span></a>
      <button type="button" className="cover-arrow" aria-label="Next workflow slide" onClick={() => step(1)}>→</button>
    </div>
  </section>;
}
