import { goToSection } from "./cover";

const features = [
  { title: "01 / ANALYSE", text: "Identify requirements and review their evidence.", target: "request" },
  { title: "02 / REFINE", text: "Resolve questions, edit the brief and track the checklist.", target: "report-questions" },
  { title: "03 / SHARE", text: "Export PDF or DOCX and create a client view.", target: "report-export" },
];

function FeatureIcon({ index }) {
  const paths = [
    <g key="analyse"><path d="M11 8h20l6 6v25H11Z"/><path d="M30 8v8h7M16 21h15M16 27h12M16 33h9"/></g>,
    <g key="refine"><path d="M9 15h30M9 24h30M9 33h30"/><circle cx="19" cy="15" r="4"/><circle cx="30" cy="24" r="4"/><circle cx="16" cy="33" r="4"/></g>,
    <g key="share"><path d="M12 26v12h24V26M24 29V9M16 17l8-8 8 8"/></g>,
  ];
  return <span className="feature-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths[index]}</svg></span>;
}

export function FeatureTiles({ hasResult }) {
  return <nav className="workspace-features" aria-label="Workspace features">
    {features.map((feature, index) => {
      const target = index && !hasResult ? "request" : feature.target;
      return <a className="workspace-feature" key={feature.title} href={"#" + target} onClick={event => {
        if (goToSection(target)) event.preventDefault();
      }}>
        <FeatureIcon index={index} />
        <div><span>{feature.title}</span><p>{feature.text}</p>
          {index > 0 && !hasResult && <small>Available after analysis</small>}
        </div>
      </a>;
    })}
  </nav>;
}

export function Creators() {
  return <section className="creators-section" aria-labelledby="creators-title">
    <div className="creators-inner">
      <p className="creators-kicker">BRIEFREADY / THE TEAM</p>
      <h2 id="creators-title">The creators<span>.</span></h2>
      <div className="creator-grid">
        {["Joe Kokku", "Prasamsitha Jupalli"].map((name, index) => <article className="creator-card" key={name}>
          <span className="creator-number" aria-hidden="true">0{index + 1}</span>
          <p>CREATOR / 0{index + 1}</p><h3>{name}</h3>
        </article>)}
      </div>
    </div>
  </section>;
}
