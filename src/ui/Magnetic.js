import React from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useReducedMotionSetting } from "./motionPreference";

const spring = { stiffness: 220, damping: 18, mass: 0.6 };

/** Pulls its child a few pixels toward the mouse. For primary actions only. */
export default function Magnetic({ children, strength = 0.22, className = "" }) {
  const reduce = useReducedMotionSetting();
  const x = useSpring(useMotionValue(0), spring);
  const y = useSpring(useMotionValue(0), spring);
  const move = (event) => {
    if (reduce || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * strength);
    y.set((event.clientY - box.top - box.height / 2) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return (
    <motion.span className={className} style={{ x, y, display: "inline-flex" }} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </motion.span>
  );
}
