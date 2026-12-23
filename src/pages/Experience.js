import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { profile, roles, terms } from "../content";
import { setFieldQuery } from "../field/fieldBus";
import { useHashTarget } from "../ui/useHashTarget";
import "./experience.css";

const PREVIEW = 3;
const termLabel = Object.fromEntries(terms.map((term) => [term.id, term.label]));
const isCurrent = (role) => /present|current|now/i.test(role.end);

/** Months in a role, so longer stays take more of the timeline. Unreadable dates count as a year. */
function monthsIn(role) {
  const from = new Date(`1 ${role.start}`);
  const to = isCurrent(role) ? new Date() : new Date(`1 ${role.end}`);
  const months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1;
  return months > 0 ? months : 12;
}

function Dates({ role }) {
  return <>{role.start} to {isCurrent(role) ? "now" : role.end}</>;
}

/** The role crossing a thin band just below the nav is the one being read. */
function useActiveRole() {
  const [active, setActive] = useState(roles[0].id);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find((item) => item.isIntersecting);
      if (entry) setActive(entry.target.id);
    }, { rootMargin: "-24% 0px -75% 0px" });
    roles.forEach((role) => observer.observe(document.getElementById(role.id)));
    return () => observer.disconnect();
  }, []);
  return active;
}

function Role({ role, open, active, found }) {
  const canToggle = !open && role.points.length > PREVIEW;
  const [expanded, setExpanded] = useState(false);
  const button = useRef(null);
  const before = useRef(null);
  const listId = `exp-points-${role.id}`;
  const shown = canToggle && !expanded ? role.points.slice(0, PREVIEW) : role.points;

  const toggle = useCallback(() => {
    before.current = expanded ? button.current.getBoundingClientRect().top : null;
    setExpanded(!expanded);
  }, [expanded]);

  // Closing removes text above the button; keep the button under the pointer.
  useLayoutEffect(() => {
    if (before.current === null) return;
    const shift = button.current.getBoundingClientRect().top - before.current;
    before.current = null;
    if (shift) window.scrollBy(0, shift);
  }, [expanded]);

  return (
    <article id={role.id} tabIndex={-1} className="exp-role" data-active={active} data-found={found} aria-labelledby={`exp-title-${role.id}`}>
      <h2 id={`exp-title-${role.id}`}>{role.title}</h2>
      <p className="exp-place">
        <span className="exp-company">{role.company}</span>
        {role.location && <span>{role.location}</span>}
        <span className="exp-dates"><Dates role={role} /></span>
      </p>
      <ul className="exp-points" id={listId}>
        {shown.map((point, i) => <li key={i} className={i >= PREVIEW && canToggle ? "is-added" : ""}>{point}</li>)}
      </ul>
      {canToggle && (
        <button ref={button} type="button" className="btn btn-quiet exp-toggle" aria-expanded={expanded} aria-controls={listId} onClick={toggle}>
          {expanded ? "Show fewer" : `Show all ${role.points.length} points`}
          <span className="sr-only"> for {role.company}</span>
        </button>
      )}
      {role.terms?.length > 0 && (
        <ul className="exp-terms" aria-label={`Terms for ${role.company}`}>
          {role.terms.map((id) => <li key={id}>{termLabel[id] || id}</li>)}
        </ul>
      )}
    </article>
  );
}

export default function Experience() {
  const target = useHashTarget();
  const active = useActiveRole();

  useEffect(() => {
    const role = roles.find((item) => item.id === active);
    // A soft pin: the cursor takes over again while it is on open background.
    setFieldQuery(role?.terms || null, { soft: true });
  }, [active]);
  useEffect(() => () => setFieldQuery(null), []);

  // With many roles on a short screen the timeline scrolls; keep the current one in it.
  const nav = useRef(null);
  useEffect(() => {
    const link = nav.current.querySelector("[aria-current]");
    if (link) nav.current.scrollTop = link.parentElement.offsetTop - nav.current.clientHeight / 2;
  }, [active]);

  const now = roles.find(isCurrent);
  return (
    <div className="exp">
      <header className="wrap page-top exp-head">
        <h1>Where I've worked and what I built there</h1>
        <p className="lede">
          {now ? `I'm currently ${/^[aeiou]/i.test(now.title) ? "an" : "a"} ${now.title}${now.location === "Contract" ? " on contract" : ""} at ${now.company}. ` : `I'm an ${profile.role}. `}
          Newest role first.
        </p>
      </header>

      <div className="wrap exp-body">
        <nav ref={nav} className="exp-nav" aria-label="Roles">
          <ol>
            {roles.map((role) => (
              <li key={role.id} style={{ flexGrow: monthsIn(role) }}>
                <Link to={`#${role.id}`} aria-current={active === role.id ? "true" : undefined}>
                  <span className="exp-nav-company">{role.company}</span>
                  <span className="exp-nav-dates"><Dates role={role} /></span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div className="exp-roles">
          {roles.map((role, i) => (
            <Role key={role.id} role={role} open={i === 0} active={active === role.id} found={target === role.id} />
          ))}
          <div className="exp-end">
            <h2>Want the short version?</h2>
            <p className="muted">My resume has all of this in a file you can download. If something here fits what you need, send me a note.</p>
            <div className="exp-end-links">
              <Link className="btn btn-solid" to="/contact">Contact me</Link>
              <Link className="btn btn-quiet" to="/resume">See my resume</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
