import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useReducedMotionSetting } from "./motionPreference";
import "./cursor.css";

const FINE = "(pointer: fine)";
const spring = { stiffness: 420, damping: 34, mass: 0.6 };

function Ring() {
  const ring = useRef(null);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, spring);
  const springY = useSpring(y, spring);

  useEffect(() => {
    // State lives in data attributes, so moving the mouse never re-renders React.
    const set = (name, value) => { if (ring.current) ring.current.dataset[name] = value; };
    let shown = false;
    const show = (value) => { shown = value; set("visible", value); };
    const move = (event) => {
      if (event.pointerType === "touch") return;
      const target = event.target instanceof Element ? event.target : null;
      const typing = Boolean(target && target.closest("input, textarea"));
      if (!typing && !shown) {
        // Appear where the pointer is instead of trailing in from where it was
        // last seen. Set twice so the spring also starts with no velocity.
        for (let i = 0; i < 2; i += 1) {
          springX.set(event.clientX, false);
          springY.set(event.clientY, false);
        }
      }
      x.set(event.clientX);
      y.set(event.clientY);
      show(!typing);
      set("over", Boolean(target && target.closest("a, button, [role=button]")));
    };
    const down = (event) => { if (event.pointerType !== "touch") set("down", true); };
    const up = () => set("down", false);
    const leave = () => show(false);
    const root = document.documentElement;
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    root.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
    };
  }, [x, y, springX, springY]);

  return <motion.div ref={ring} className="cursor-ring" aria-hidden="true" style={{ x: springX, y: springY }}><span /></motion.div>;
}

export default function Cursor() {
  const reduced = useReducedMotionSetting();
  const [fine, setFine] = useState(() => window.matchMedia(FINE).matches);
  useEffect(() => {
    const query = window.matchMedia(FINE);
    const sync = () => setFine(query.matches);
    if (query.addEventListener) query.addEventListener("change", sync); else query.addListener(sync);
    return () => { if (query.removeEventListener) query.removeEventListener("change", sync); else query.removeListener(sync); };
  }, []);
  return fine && !reduced ? <Ring /> : null;
}
