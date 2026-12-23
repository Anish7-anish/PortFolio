import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Glass from "../ui/Glass";
import Magnetic from "../ui/Magnetic";
import ReactiveName from "../ui/ReactiveName";
import FieldSearch from "../ui/FieldSearch";
import { setFieldQuery } from "../field/fieldBus";
import { clusters, profile, repos } from "../content";
import "./home.css";

const [firstName, ...otherNames] = profile.name.split(" ");
const nameLines = [firstName, otherNames.join(" ")];
const [lead, btec, microgrid] = ["personal-rag", "btec", "microgrid"].map((id) => repos.find((repo) => repo.id === id));

const RepoLink = ({ repo }) => (
  <a className="home-cover" href={repo.code} target="_blank" rel="noopener noreferrer">{repo.title}<span className="sr-only">, code on GitHub, opens in a new tab</span></a>
);

/** How the RAG app answers a question, as its README describes it. */
function RagFlow() {
  return (
    <ol className="home-flow" aria-label="How it answers a question">
      <li className="home-flow-step"><strong>Your documents</strong><span>Uploaded by you</span></li>
      <li className="home-flow-step"><strong>SQLite corpus</strong><span>Searched on your machine</span></li>
      <li className="home-flow-step home-flow-split">
        <div><strong>Groq</strong><span>Writes the answer</span></div>
        <div className="home-flow-fallback"><strong>Ollama</strong><span>Local fallback</span></div>
      </li>
    </ol>
  );
}

/* Both drawings are sketches of the idea, not plots of real readings. */
const AnomalySketch = () => (
  <svg className="home-sketch" viewBox="0 0 650 120" aria-hidden="true">
    <path className="home-sketch-band" d="M0 44 C80 34 140 50 220 40 S420 48 500 40 S610 42 650 36 V90 C590 96 540 84 460 92 S300 84 220 92 S80 84 0 94 Z" />
    <path className="home-sketch-line" d="M0 68 l18 -8 16 12 18 -16 20 14 16 -6 20 12 18 -18 16 10 20 -4 18 10 20 -14 18 8 16 -4 18 6 18 -10 20 12 16 -8 18 6 20 -10 14 -46 12 8 14 46 18 -8 20 10 18 -12 16 6 20 -8 18 12 20 -10 18 6 20 -4 18 8 22 -6 20 8 18 -10 20 6" />
    <circle className="home-sketch-dot" cx="358" cy="14" r="13" />
  </svg>
);
const ForecastSketch = () => (
  <svg className="home-sketch" viewBox="0 0 480 124.5" aria-hidden="true">
    <path className="home-sketch-line" d="M0 88 C24 88 34 30 60 30 S96 92 122 92 S156 40 182 40 S218 90 244 90 S278 26 304 26" />
    <path className="home-sketch-line home-sketch-next" d="M304 26 C332 26 340 90 366 90 S400 36 426 36 S462 84 480 86" />
  </svg>
);

function Topics() {
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);
  const active = hovered || pinned;

  useEffect(() => {
    const cluster = clusters.find(({ id }) => id === active);
    setFieldQuery(cluster ? cluster.terms.map((term) => term.id) : null);
  }, [active]);
  useEffect(() => () => setFieldQuery(null), []);

  return (
    <ul className="home-topics">
      {clusters.map(({ id, name, note, terms }) => (
        <li
          key={id}
          className="home-topic"
          data-active={active === id}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(id)}
          onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(null)}
        >
          <h3>
            <button
              type="button"
              className="home-topic-name"
              aria-pressed={pinned === id}
              onClick={() => setPinned(pinned === id ? null : id)}
              onFocus={(event) => event.target.matches(":focus-visible") && setHovered(id)}
              onBlur={() => setHovered(null)}
            >
              {name}
            </button>
          </h3>
          <div className="home-topic-body">
            <p>{note}</p>
            <p className="home-topic-terms">{terms.map((term) => term.label).join(", ")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <section className="home-hero wrap">
        <div className="home-intro">
          <h1 className="home-title">
            <span className="home-enter"><ReactiveName name={profile.name} lines={nameLines} /></span>{" "}
            <span className="home-role home-enter">{profile.role}</span>
          </h1>
          <p className="home-headline home-enter">{profile.headline}</p>
          <div className="home-actions home-enter">
            <Magnetic><Link className="btn btn-solid" to="/contact">Contact me</Link></Magnetic>
            <Link className="btn btn-quiet" to="/experience">See my experience</Link>
          </div>
        </div>
        <FieldSearch className="home-enter" />
      </section>

      <section className="section wrap" aria-labelledby="home-projects">
        <h2 className="home-heading" id="home-projects">Things I have built in the open</h2>
        <Glass as="article" className="home-lead">
          <div className="home-lead-text">
            <h3 className="home-lead-title"><RepoLink repo={lead} /></h3>
            <p>{lead.summary}</p>
            <p className="muted">{lead.stack.join(", ")}</p>
          </div>
          <RagFlow />
        </Glass>
        <div className="home-pair">
          <Glass as="article" className="home-small">
            <AnomalySketch />
            <h3><RepoLink repo={btec} /></h3>
            <p>{btec.summary}</p>
          </Glass>
          <Glass as="article" className="home-small">
            <ForecastSketch />
            <h3><RepoLink repo={microgrid} /></h3>
            <p>{microgrid.summary}</p>
          </Glass>
        </div>
        <a className="btn btn-quiet home-more" href={profile.github} target="_blank" rel="noopener noreferrer">See more on GitHub<span className="sr-only">, opens in a new tab</span></a>
      </section>

      <section className="section wrap home-next" aria-labelledby="home-topics">
        <h2 className="home-heading" id="home-topics">What I work on</h2>
        <p className="home-topics-help">Pick a topic to find its terms in the background.</p>
        <Topics />
      </section>

      <section className="section wrap home-next home-close" aria-labelledby="home-close">
        <h2 id="home-close">Have an AI product to build?</h2>
        <p className="lede">Tell me what you are building and where it gets stuck.</p>
        <Magnetic><Link className="btn btn-solid" to="/contact">Contact me</Link></Magnetic>
      </section>
    </>
  );
}
