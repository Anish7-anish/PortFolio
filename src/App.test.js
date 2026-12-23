import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { buildMailto } from "./pages/Contact";
import { profile } from "./content";

// jsdom has no layout or canvas. Every context method is a no-op that returns
// something measurable, so the field can draw into nothing.
beforeAll(() => {
  const context = new Proxy({}, {
    get: (target, key) => (key in target ? target[key] : () => ({ width: 0, addColorStop() {} })),
  });
  HTMLCanvasElement.prototype.getContext = () => context;
  window.matchMedia = (query) => ({
    matches: false, media: query,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  });
  class Observer { observe() {} unobserve() {} disconnect() {} }
  window.ResizeObserver = Observer;
  window.IntersectionObserver = Observer;
  window.scrollTo = () => {};
  Range.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 });
});

const visit = (path) => {
  window.history.pushState({}, "", path);
  return render(<App />);
};

afterEach(() => jest.restoreAllMocks());

test("home shows the name and role", () => {
  visit("/");
  const main = screen.getByRole("main");
  const heading = screen.getByRole("heading", { level: 1 });
  // The hero may split the name into letters, so compare without whitespace.
  const plain = (text) => text.replace(/\s+/g, "");
  expect(plain(heading.textContent + (heading.getAttribute("aria-label") || ""))).toContain(plain(profile.name));
  expect(plain(main.textContent)).toContain(plain(profile.role));
});

test("the current page is marked in the navigation", () => {
  visit("/contact");
  expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
});

test("the menu closes on Escape and gives focus back", async () => {
  visit("/contact");
  const button = screen.getByRole("button", { name: "Menu" });
  userEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(document.getElementById("nav-panel")).toContainElement(document.activeElement);
  fireEvent.keyDown(document.activeElement, { key: "Escape" });
  expect(button).toHaveAttribute("aria-expanded", "false");
  await waitFor(() => expect(button).toHaveFocus());
});

test("contact form names each problem and focuses the first", () => {
  const open = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  visit("/contact");
  userEvent.click(screen.getByRole("button", { name: "Open in email app" }));

  const name = screen.getByLabelText("Your name");
  expect(name).toHaveFocus();
  expect(name).toHaveAttribute("aria-invalid", "true");
  expect(name).toHaveAccessibleDescription(/add your name/i);
  expect(screen.getByLabelText("Your email")).toHaveAccessibleDescription(/add your email/i);
  expect(screen.getByLabelText("Message")).toHaveAccessibleDescription(/write a message/i);

  userEvent.type(screen.getByLabelText("Your email"), "priya@");
  expect(screen.getByLabelText("Your email")).toHaveAccessibleDescription(/name@company\.com/i);
  expect(open).not.toHaveBeenCalled();
});

test("a valid contact form opens the email it describes and keeps the values", () => {
  let href;
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click() { href = this.href; });
  visit("/contact");
  userEvent.type(screen.getByLabelText("Your name"), "Priya Shah");
  userEvent.type(screen.getByLabelText("Your email"), "priya@example.com");
  userEvent.click(screen.getByLabelText("A project"));
  userEvent.type(screen.getByLabelText("Message"), "Hello there");
  userEvent.click(screen.getByRole("button", { name: "Open in email app" }));

  expect(href).toBe(buildMailto({ name: "Priya Shah", email: "priya@example.com", topic: "project", message: "Hello there" }).href);
  expect(screen.getByText(/if nothing opened/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copy message" })).toBeInTheDocument();
  expect(screen.getByLabelText("Message")).toHaveValue("Hello there");
});

test("buildMailto encodes reserved characters and line breaks", () => {
  const { href, subject } = buildMailto({ name: " Sam & Co ", email: "sam@example.com", topic: "role", message: "50% RAG?\nYes & more" });
  expect(subject).toBe("About a role, from Sam & Co");
  expect(href.startsWith(`mailto:${profile.email}?subject=`)).toBe(true);
  expect(href.split("&")).toHaveLength(2);
  const params = new URLSearchParams(href.split("?")[1]);
  expect(params.get("subject")).toBe(subject);
  expect(params.get("body")).toBe("50% RAG?\r\nYes & more\r\n\r\nSam & Co\r\nsam@example.com");
});
