import React, { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Copy } from "lucide-react";
import Glass from "../ui/Glass";
import Magnetic from "../ui/Magnetic";
import { profile } from "../content";
import "./contact.css";

const topics = [
  { id: "role", label: "A role", subject: "About a role, from" },
  { id: "project", label: "A project", subject: "About a project, from" },
  { id: "other", label: "Something else", subject: "Message from" },
];
const fields = ["name", "email", "message"];
// Some email apps cut off links longer than about 2,000 characters.
const LONG_LINK = 1900;

/** Turns the form values into an email: subject, body and the mailto link. */
export function buildMailto({ name, email, topic, message }, to = profile.email) {
  const { subject: start } = topics.find((item) => item.id === topic) || topics[2];
  const subject = `${start} ${name.trim().replace(/\s+/g, " ")}`;
  const body = `${message.trim().replace(/\r?\n/g, "\r\n")}\r\n\r\n${name.trim()}\r\n${email.trim()}`;
  return { subject, body, href: `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}

export function validateField(field, value) {
  const text = value.trim();
  if (field === "name" && !text) return "Add your name so I know who is writing.";
  if (field === "email" && !text) return "Add your email address so I can reply.";
  if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text)) return "Check this address. It should look like name@company.com.";
  if (field === "message" && !text) return "Write a message before opening your email app.";
  return "";
}

async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const active = document.activeElement;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (failure) { /* reported to the visitor below */ }
    area.remove();
    active?.focus?.({ preventScroll: true });
    return copied;
  }
}

function CopyButton({ text, label, failed }) {
  const [state, setState] = useState("idle");
  const timer = useRef();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; clearTimeout(timer.current); };
  }, []);
  const copy = async () => {
    const copied = await writeClipboard(text);
    if (!mounted.current) return;
    setState(copied ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), copied ? 2400 : 8000);
  };
  const copied = state === "copied";
  return (
    <>
      <button type="button" className="btn btn-quiet contact-copy" onClick={copy}>
        {copied ? <Check size="1.125rem" aria-hidden="true" /> : <Copy size="1.125rem" aria-hidden="true" />}
        <span className="contact-copy-label">
          <span className={copied ? "contact-copy-off" : ""} aria-hidden={copied}>{label}</span>
          <span className={copied ? "" : "contact-copy-off"} aria-hidden={!copied}>Copied</span>
        </span>
      </button>
      <span className={state === "failed" ? "contact-copy-failed" : "sr-only"} aria-live="polite">
        {copied ? "Copied" : state === "failed" ? failed : ""}
      </span>
    </>
  );
}

function Field({ id, label, error, as: Tag = "input", ...rest }) {
  return (
    <div className="contact-field">
      <label className="contact-label" htmlFor={`contact-${id}`}>{label}</label>
      <Tag
        id={`contact-${id}`}
        name={id}
        className="contact-input"
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `contact-${id}-error` : undefined}
        {...rest}
      />
      <p className="contact-error" id={`contact-${id}-error`}>{error && <CircleAlert size="0.875rem" aria-hidden="true" />}{error}</p>
    </div>
  );
}

function ContactForm() {
  const [values, setValues] = useState({ name: "", email: "", topic: "role", message: "" });
  const [errors, setErrors] = useState({});
  const [opened, setOpened] = useState(false);
  const form = useRef(null);
  const mail = buildMailto(values);

  const change = ({ target: { name, value } }) => {
    setValues((current) => ({ ...current, [name]: value }));
    // Once a field has an error, keep it current as the visitor fixes it.
    if (errors[name]) setErrors((current) => ({ ...current, [name]: validateField(name, value) }));
  };
  const blur = ({ target: { name, value } }) => {
    // Skipping past an empty field is not a mistake yet; submitting it is.
    if (value.trim()) setErrors((current) => ({ ...current, [name]: validateField(name, value) }));
  };
  const submit = (event) => {
    event.preventDefault();
    const found = Object.fromEntries(fields.map((field) => [field, validateField(field, values[field])]));
    setErrors(found);
    const invalid = fields.find((field) => found[field]);
    if (invalid) {
      form.current.elements[invalid].focus();
      return;
    }
    const link = document.createElement("a");
    link.href = mail.href;
    link.click();
    setOpened(true);
  };
  const bind = (id) => ({ id, value: values[id], error: errors[id], onChange: change, onBlur: blur });

  return (
    <Glass as="form" ref={form} className="contact-form" onSubmit={submit} noValidate aria-label="Write a message">
      <div className="contact-pair">
        <Field {...bind("name")} label="Your name" autoComplete="name" />
        <Field {...bind("email")} label="Your email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} />
      </div>
      <fieldset className="contact-topics">
        <legend className="contact-label">What it's about</legend>
        <div className="contact-pills">
          {topics.map(({ id, label }) => (
            <label key={id} className="contact-pill">
              <input type="radio" name="topic" value={id} checked={values.topic === id} onChange={change} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field {...bind("message")} label="Message" as="textarea" rows={5} autoComplete="off" />
      <div className="contact-submit">
        <Magnetic><button type="submit" className="btn btn-solid">Open in email app</button></Magnetic>
        <p className="contact-note">This fills in an email for you. Nothing is sent until you press send there.</p>
      </div>
      <div className="contact-after" role="status">
        {opened && (
          <p>
            Your email app should now show the message.{" "}
            {mail.href.length > LONG_LINK && "It is a long one, so check that the end was not cut off. "}
            If nothing opened, copy it and send it to {profile.email}.
          </p>
        )}
      </div>
      {opened && (
        <CopyButton
          text={`To: ${profile.email}\r\nSubject: ${mail.subject}\r\n\r\n${mail.body}`}
          label="Copy message"
          failed="Copying was blocked by the browser. Select the text in the message box and copy it from there."
        />
      )}
    </Glass>
  );
}

export default function Contact() {
  return (
    <section className="wrap page-top contact-page">
      <div className="contact-intro">
        <h1>Have a role or a project? Write to me.</h1>
        <p className="lede contact-lede">
          I build AI agents, models and the full stack around them. If your team is hiring for that, or has a problem that needs it, tell me about it.
        </p>
        <div className="contact-direct">
          <a className="contact-email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="contact-actions">
            <CopyButton text={profile.email} label="Copy email" failed="Copying was blocked by the browser. Select the address above and copy it." />
            <a className="contact-link" href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="contact-link" href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </div>
      <ContactForm />
    </section>
  );
}
