import React from "react";
import { profile } from "../content";
import "./footer.css";

export default function Footer() {
  return (
    <footer className="footer-root">
      <div className="wrap">
        <div className="footer-row">
          <p className="footer-who">
            <span className="footer-name">{profile.name}</span>
            <span className="muted">{profile.role}</span>
          </p>
          <ul className="footer-links">
            <li><a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
            <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
