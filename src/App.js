import React, { useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import VectorField from "./field/VectorField";
import Cursor from "./ui/Cursor";
import Navbar from "./ui/Navbar";
import Footer from "./ui/Footer";
import PageTransition, { usePageTransition } from "./ui/PageTransition";
import { restingTop, takeRestore } from "./ui/scrollMemory";
import Home from "./pages/Home";
import About from "./pages/About";
import Experience from "./pages/Experience";
import Resume from "./pages/Resume";
import Contact from "./pages/Contact";
import { profile } from "./content";

const titles = {
  "/": `${profile.name}, ${profile.role}`,
  "/about": `About ${profile.name}`,
  "/experience": `${profile.name}'s experience`,
  "/resume": `${profile.name}'s resume`,
  "/contact": `Contact ${profile.name}`,
};

let firstPage = true;

function PageShell({ children }) {
  const { pathname, hash } = useLocation();
  const main = useRef(null);
  useEffect(() => {
    document.title = titles[pathname] || titles["/"];
    // Move keyboard and screen reader users to the new page, but not on first load.
    if (!firstPage) main.current.focus({ preventScroll: true });
    firstPage = false;
    const target = hash && document.getElementById(hash.slice(1));
    const back = takeRestore();
    if (back !== null) window.scrollTo(0, back);
    else if (target) {
      window.scrollTo(0, restingTop(target));
      target.focus({ preventScroll: true });
    } else window.scrollTo(0, 0);
    // The shell mounts once per route; hash changes on a page are handled there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="page">
      <main id="main" ref={main} tabIndex={-1}>{children}</main>
      <Footer />
    </div>
  );
}

const page = (element) => <PageShell>{element}</PageShell>;

function Shell() {
  const location = useLocation();
  const { shown, phase, origin } = usePageTransition(location);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <VectorField route={location.pathname} />
      <Cursor />
      <Navbar />
      <Routes location={shown} key={shown.pathname}>
        <Route path="/" element={page(<Home />)} />
        <Route path="/about" element={page(<About />)} />
        <Route path="/experience" element={page(<Experience />)} />
        <Route path="/resume" element={page(<Resume />)} />
        <Route path="/contact" element={page(<Contact />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PageTransition phase={phase} origin={origin} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
