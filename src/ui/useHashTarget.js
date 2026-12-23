import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { isReduced } from "./motionPreference";

const TARGET_MS = 2200;

/**
 * Returns the id in the URL hash for a moment after it is followed, so the item can
 * show it was found. App scrolls on load; this covers hash links used on the page.
 * (Router links use pushState, which never updates the CSS :target selector.)
 */
export function useHashTarget() {
  const { hash, key } = useLocation();
  const first = useRef(true);
  const [target, setTarget] = useState(null);
  useEffect(() => {
    const initial = first.current;
    first.current = false;
    const id = hash.slice(1);
    const el = id && document.getElementById(id);
    if (!el) { setTarget(null); return undefined; }
    if (!initial) {
      el.scrollIntoView({ behavior: isReduced() ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }
    setTarget(id);
    const timer = setTimeout(() => setTarget(null), TARGET_MS);
    return () => clearTimeout(timer);
  }, [hash, key]);
  return target;
}
