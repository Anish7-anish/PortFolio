import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Pause, Play, Sun, X } from "lucide-react";
import ColorModeContext from "../ColorModeContext";
import Glass from "./Glass";
import { setMotion, useReducedMotionSetting } from "./motionPreference";
import { profile } from "../content";
import "./navbar.css";

const links = [
  { to: "/about", label: "About" },
  { to: "/experience", label: "Experience" },
  { to: "/resume", label: "Resume" },
  { to: "/contact", label: "Contact" },
];
const easeOut = [0.23, 1, 0.32, 1];
const WIDE = "(min-width: 900px)"; // keep in step with navbar.css
const MotionGlass = motion(Glass);

/** Crossfades the whole page, canvas included, where the browser supports it. */
function crossfade(change, reduce) {
  if (reduce || !document.startViewTransition) {
    change();
    return;
  }
  const transition = document.startViewTransition(() => {
    change();
    // The theme attribute is written in an effect, just after the state update.
    return new Promise((resolve) => setTimeout(resolve, 40));
  });
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}

function Settings({ labelled = false }) {
  const { mode, toggleColorMode } = useContext(ColorModeContext);
  const reduce = useReducedMotionSetting();
  const themeLabel = mode === "dark" ? "Use light theme" : "Use dark theme";
  const motionLabel = reduce ? "Turn motion on" : "Turn motion off";
  const ThemeIcon = mode === "dark" ? Sun : Moon;
  const MotionIcon = reduce ? Play : Pause;
  const items = [
    { label: themeLabel, Icon: ThemeIcon, act: () => crossfade(toggleColorMode, reduce) },
    { label: motionLabel, Icon: MotionIcon, act: () => setMotion(reduce ? "full" : "reduced") },
  ];
  return (
    <div className={labelled ? "nav-settings nav-settings-labelled" : "nav-settings"}>
      {items.map(({ label, Icon, act }, index) => (
        <button key={index} type="button" className="nav-tool" onClick={act} title={label} aria-label={label}>
          <Icon size="1.1875rem" strokeWidth={1.9} aria-hidden="true" />
          {labelled && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const reduce = useReducedMotionSetting();
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const panel = useRef(null);
  const close = () => setOpen(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const button = menuButton.current;
    const hasScrollbar = window.innerWidth > root.clientWidth;
    const pages = [...document.querySelectorAll(".page")];
    const wide = window.matchMedia(WIDE);

    root.style.overflow = "hidden";
    if (hasScrollbar) root.style.scrollbarGutter = "stable";
    pages.forEach((page) => page.setAttribute("inert", ""));
    const first = panel.current?.querySelector("a[href], button");
    if (first) first.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
      if (event.key !== "Tab" || !panel.current) return;
      const stops = [button, ...panel.current.querySelectorAll("a[href], button")];
      const at = stops.indexOf(document.activeElement);
      const next = at < 0 ? 0 : (at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
      event.preventDefault();
      stops[next].focus();
    };
    const onWide = (event) => { if (event.matches) setOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    wide.addEventListener?.("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      wide.removeEventListener?.("change", onWide);
      root.style.overflow = "";
      root.style.scrollbarGutter = "";
      pages.forEach((page) => page.removeAttribute("inert"));
      button?.focus({ preventScroll: true });
    };
  }, [open]);

  const current = (to) => (pathname === to ? "page" : undefined);

  return (
    <header className="nav-root">
      <AnimatePresence>
        {open && (
          <motion.div
            key="scrim"
            className="nav-scrim"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.22, ease: easeOut } }}
            exit={{ opacity: 0, transition: { duration: 0.14, ease: easeOut } }}
          />
        )}
      </AnimatePresence>
      <div className="wrap nav-wrap">
        <Glass as="nav" className="nav-bar" aria-label="Main">
          <Link to="/" className="nav-mark" aria-current={current("/")} onClick={close}>{profile.name}</Link>
          <ul className="nav-links">
            {links.map(({ to, label }) => (
              <li key={to} className={to === "/contact" ? "nav-item nav-item-contact" : "nav-item"}>
                <Link to={to} className="nav-link" aria-current={current(to)}>{label}</Link>
                {pathname === to && (
                  <motion.span
                    layoutId="nav-current"
                    className="nav-current"
                    aria-hidden="true"
                    transition={reduce ? { duration: 0 } : { duration: 0.42, ease: easeOut }}
                  />
                )}
              </li>
            ))}
          </ul>
          <Settings />
          <button
            ref={menuButton}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="nav-panel"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size="1.25rem" aria-hidden="true" /> : <Menu size="1.25rem" aria-hidden="true" />}
            <span>{open ? "Close" : "Menu"}</span>
          </button>
        </Glass>
        <AnimatePresence>
          {open && (
            <MotionGlass
              key="panel"
              ref={panel}
              as="nav"
              id="nav-panel"
              className="nav-panel"
              aria-label="Menu"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.97 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease: easeOut } }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.98, transition: { duration: 0.14, ease: easeOut } }}
            >
              <ul className="nav-panel-links">
                {links.map(({ to, label }) => (
                  <li key={to}>
                    <Link to={to} className="nav-panel-link" aria-current={current(to)} onClick={close}>{label}</Link>
                  </li>
                ))}
              </ul>
              <Settings labelled />
            </MotionGlass>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
