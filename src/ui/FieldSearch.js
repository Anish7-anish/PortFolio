import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Glass from "./Glass";
import { terms } from "../content";
import { onNearest, setFieldQuery } from "../field/fieldBus";
import { searchSite } from "../field/search";
import "./FieldSearch.css";

const labels = Object.fromEntries(terms.map((term) => [term.id, term.label]));
const suggestions = [["Claude Code", "claude code"], ["Agents", "agents"], ["RAG", "RAG"], ["Anomaly detection", "anomaly"]];
// Repositories open on GitHub; roles open on this site.
const ResultLink = ({ to, href, children, ...rest }) => (href
  ? <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>
  : <Link to={to} {...rest}>{children}</Link>);
const empty = { text: "", results: [], termIds: [] };

/** Keyword search over the site's own content. Matching terms light up in the field behind it. */
export default function FieldSearch({ className = "" }) {
  const [value, setValue] = useState("");
  const [found, setFound] = useState(empty);
  const [nearest, setNearest] = useState([]);
  const input = useRef(null);
  const timer = useRef(0);

  const run = useCallback((text) => {
    clearTimeout(timer.current);
    const query = text.trim();
    const next = query ? { text: query, ...searchSite(query) } : empty;
    setFound(next);
    setFieldQuery(next.termIds.length ? next.termIds : null);
  }, []);

  const change = (text) => {
    setValue(text);
    clearTimeout(timer.current);
    if (text.trim()) timer.current = setTimeout(() => run(text), 140);
    else run("");
  };
  const pick = (text) => { setValue(text); run(text); };
  const clear = () => { pick(""); input.current.focus(); };

  useEffect(() => () => { clearTimeout(timer.current); setFieldQuery(null); }, []);
  useEffect(() => onNearest((ids) => setNearest((ids || []).slice(0, 3))), []);

  const submit = (event) => {
    event.preventDefault();
    run(value);
    // Puts the on-screen keyboard away so the results are visible.
    if (window.matchMedia("(pointer: coarse)").matches) input.current.blur();
  };
  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !value) return;
    event.preventDefault();
    clear();
  };

  const { text, results, termIds } = found;
  const count = results.length === 1 ? "1 match" : `${results.length} matches`;

  return (
    <Glass as="form" role="search" className={`search ${className}`} onSubmit={submit} onKeyDown={onKeyDown}>
      <label className="search-label" htmlFor="search-input">Search my work</label>
      <div className="search-bar">
        <div className="search-field">
          <input
            ref={input}
            id="search-input"
            className="search-input"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck="false"
            placeholder="Tool, topic or company"
            value={value}
            onChange={(event) => change(event.target.value)}
          />
          {value && <button type="button" className="search-clear" onClick={clear}>Clear</button>}
        </div>
        <ul className="search-suggestions" aria-label="Suggested searches">
          {suggestions.map(([label, query]) => (
            <li key={label}>
              <button type="button" className="search-chip" aria-pressed={text === query} onClick={() => pick(text === query ? "" : query)}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="sr-only" aria-live="polite">{text && (results.length ? `${count} for ${text}` : `No matches for ${text}`)}</p>

      <div className="search-out">
        {!text && (
          <div className="search-idle">
            <p>Matching terms light up in the background.</p>
            <p className="search-nearest" aria-hidden="true">
              {nearest.length > 0 && `Near your cursor: ${nearest.map((id) => labels[id]).filter(Boolean).join(", ")}`}
            </p>
          </div>
        )}
        {text && results.length > 0 && (
          <ul className="search-results">
            {results.map((result) => (
              <li key={`${result.kind}-${result.id}`}>
                <ResultLink
                  to={result.to}
                  href={result.href}
                  className="search-result"
                  onMouseEnter={() => setFieldQuery(result.termIds)}
                  onMouseLeave={() => setFieldQuery(termIds)}
                  onFocus={() => setFieldQuery(result.termIds)}
                  onBlur={() => setFieldQuery(termIds)}
                >
                  <span className="search-title">{result.title}</span>
                  <span className="search-kind">{result.kind}</span>
                  {result.href && <span className="sr-only">, opens in a new tab</span>}
                </ResultLink>
              </li>
            ))}
          </ul>
        )}
        {text && !results.length && (
          <p className="search-none">
            {termIds.length
              ? `Nothing written up under “${text}”, but it is lit up in the background. Try RAG, Docker or healthcare.`
              : `Nothing here mentions “${text}”. Try a tool like Docker, or a topic like agents.`}
          </p>
        )}
      </div>
    </Glass>
  );
}
