import React, { useEffect, useRef, useState } from "react";
import { useNavigationType } from "react-router-dom";
import { isReduced } from "./motionPreference";
import { clearRestore, queueRestore, saveScroll, takeRestore } from "./scrollMemory";
import "./pageTransition.css";

const PANES = 10;
/* Must cover --t-pane plus the longest stagger in pageTransition.css. */
const SWEEP_MS = 480;

/**
 * Holds the outgoing page until panes of ribbed glass have covered it, then swaps
 * and lets them slide on. `location` is live; the returned `shown` is what to render.
 */
export function usePageTransition(location) {
  const [shown, setShown] = useState(location);
  const [phase, setPhase] = useState(() => (isReduced() ? "idle" : "covered"));
  const [origin, setOrigin] = useState((PANES - 1) / 2);
  const current = useRef(location);
  const clickX = useRef(null);
  const type = useNavigationType();

  useEffect(() => {
    // The ripple starts where the visitor clicked; keyboard use starts it in the middle.
    const onClick = (event) => { clickX.current = event.detail ? event.clientX : null; };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const swap = () => { current.current = location; setShown(location); };
    if (location !== current.current) {
      saveScroll(current.current.key);
      if (type === "POP") queueRestore(location.key);
      else clearRestore();
    }
    if (location.pathname === current.current.pathname) {
      if (location !== current.current) swap();
      const back = takeRestore();
      if (back !== null) window.scrollTo(0, back);
      setPhase((value) => (value === "idle" ? value : "reveal"));
      return undefined;
    }
    if (isReduced()) { swap(); setPhase("idle"); return undefined; }
    const x = clickX.current;
    setOrigin(x === null ? (PANES - 1) / 2 : Math.min(PANES - 1, Math.floor((x / window.innerWidth) * PANES)));
    setPhase("cover");
    const timer = setTimeout(() => { swap(); setPhase("reveal"); }, SWEEP_MS);
    return () => clearTimeout(timer);
  }, [location, type]);

  useEffect(() => {
    if (phase !== "reveal") return undefined;
    const timer = setTimeout(() => setPhase("idle"), SWEEP_MS);
    return () => clearTimeout(timer);
  }, [phase, shown]);

  return { shown, phase, origin };
}

export default function PageTransition({ phase, origin }) {
  return (
    <div className="panes" data-phase={phase} aria-hidden="true">
      {Array.from({ length: PANES }, (_, index) => (
        <span className="pane" key={index} style={{ "--order": Math.abs(index - origin) }} />
      ))}
    </div>
  );
}
