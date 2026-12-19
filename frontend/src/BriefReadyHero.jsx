import { goToSection } from "./cover";

export default function BriefReadyHero() {
  function moveLight(event) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--hero-x", `${((event.clientX - rect.left) / rect.width - .5) * 14}px`);
    event.currentTarget.style.setProperty("--hero-y", `${((event.clientY - rect.top) / rect.height - .5) * 10}px`);
  }
  function resetLight(event) {
    event.currentTarget.style.removeProperty("--hero-x");
    event.currentTarget.style.removeProperty("--hero-y");
  }
  return <section className="brief-hero" aria-labelledby="brief-hero-title" onPointerMove={moveLight} onPointerLeave={resetLight}>
    <svg className="brief-hero-art" viewBox="0 0 2560 1440" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <radialGradient id="stage-sky" cx="50%" cy="37%" r="68%"><stop stopColor="#294b72"/><stop offset=".35" stopColor="#122b48"/><stop offset=".75" stopColor="#091a30"/><stop offset="1" stopColor="#061222"/></radialGradient>
        <linearGradient id="stage-beam" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9bceff" stopOpacity=".35"/><stop offset="1" stopColor="#7ab4ff" stopOpacity="0"/></linearGradient>
        <linearGradient id="glass-face" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#83b5eb" stopOpacity=".34"/><stop offset=".48" stopColor="#264c78" stopOpacity=".48"/><stop offset="1" stopColor="#102540" stopOpacity=".85"/></linearGradient>
        <radialGradient id="floor-light"><stop stopColor="#91bdf2" stopOpacity=".32"/><stop offset="1" stopColor="#4386cf" stopOpacity="0"/></radialGradient>
        <filter id="soft-beam" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="45"/></filter>
      </defs>
      <path fill="url(#stage-sky)" d="M0 0h2560v1440H0z"/>
      <path fill="url(#stage-beam)" d="M1190 0h180l470 1350H720Z" filter="url(#soft-beam)"/>
      <ellipse cx="1280" cy="1330" rx="920" ry="105" fill="url(#floor-light)"/>
      <g className="stage-rings" fill="none" stroke="#83b5ef">
        <ellipse cx="1280" cy="1335" rx="575" ry="65" opacity=".28" strokeWidth="3"/>
        <ellipse cx="1280" cy="1335" rx="730" ry="91" opacity=".18" strokeWidth="2"/>
        <ellipse cx="1280" cy="1335" rx="870" ry="118" opacity=".10" strokeWidth="2" strokeDasharray="8 14"/>
      </g>
      <text className="brief-ghost" x="1280" y="800" textAnchor="middle">BriefReady</text>
      <g className="hero-glass hero-glass-left" transform="translate(570 310) rotate(-9)">
        <path d="M0 18 24 0h275l18 18v171l-24 19H18L0 190Z" fill="#0a1c34" stroke="#41658d" strokeWidth="2"/>
        <path d="M0 18h275l24-18H24Z" fill="#7197c4" fillOpacity=".45"/>
        <rect y="18" width="275" height="172" rx="5" fill="url(#glass-face)" stroke="#91bdec" strokeOpacity=".65" strokeWidth="2"/>
        <g stroke="#b1d5ff" strokeWidth="5" strokeLinecap="round" opacity=".7"><path d="M28 58h74M28 94h193M28 119h154M28 144h176"/></g>
        <circle cx="240" cy="57" r="11" fill="#8cbbf3"/>
      </g>
      <g className="hero-glass hero-glass-right" transform="translate(1670 465) rotate(10)">
        <path d="M0 18 24 0h300l18 18v191l-24 19H18L0 210Z" fill="#0a1c34" stroke="#41658d" strokeWidth="2"/>
        <path d="M0 18h300l24-18H24Z" fill="#7197c4" fillOpacity=".45"/>
        <rect y="18" width="300" height="192" rx="5" fill="url(#glass-face)" stroke="#91bdec" strokeOpacity=".65" strokeWidth="2"/>
        <g fill="none" stroke="#b1d5ff" strokeWidth="4" opacity=".8"><rect x="28" y="54" width="25" height="25" rx="4"/><path d="m33 65 7 7 12-16M72 66h170M28 108h25v25H28zM72 121h142M28 158h25v25H28zM72 171h163"/></g>
      </g>
      <image className="statue-image" href="/briefready-statue.webp" x="1040" y="65" width="480" height="1250" />
    </svg>
    <div className="brief-hero-spotlight" aria-hidden="true" />
    <div className="brief-hero-shade" />
    <div className="brief-hero-copy">
      <p className="brief-hero-kicker"><span /> BRIEFREADY / PROJECT STUDIO</p>
      <h1 id="brief-hero-title">From requests<br />to <em>clarity.</em></h1>
      <p className="brief-hero-description">Analyse, refine and share a clear project brief.</p>
      <a className="brief-hero-cta" href="#workspace" onClick={e => {
        if (goToSection("workspace")) e.preventDefault();
      }}>Enter workspace <span aria-hidden="true">↓</span></a>
    </div>
    <div className="brief-hero-index" aria-hidden="true"><span>01 / 02</span><span>SCROLL TO WORKSPACE ↓</span></div>
  </section>;
}
