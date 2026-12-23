import { repos, roles, terms } from "../content";

const labels = Object.fromEntries(terms.map((term) => [term.id, term.label]));
const STOP = new Set(["a", "an", "and", "are", "can", "did", "do", "does", "for", "has", "have", "he", "his", "how", "in", "is", "it", "of", "on", "the", "to", "use", "used", "what", "where", "with", "work", "worked", "you", "your", "anish"]);
const tokens = (text) => (text.toLowerCase().match(/[a-z0-9+#]+/g) || []).filter((word) => word.length > 1 && !STOP.has(word));

const documents = [
  ...repos.map((item) => ({ id: item.id, title: item.title, kind: "Open source", href: item.code, text: `${item.summary} ${item.stack.join(" ")}`, terms: item.terms })),
  ...roles.map((item) => ({ id: item.id, title: `${item.title}, ${item.company}`, kind: "Experience", to: `/experience#${item.id}`, text: item.points.join(" "), terms: item.terms })),
].map((doc) => ({
  ...doc,
  titleWords: new Set(tokens(doc.title)),
  words: tokens(doc.text),
  termWords: new Set(doc.terms.flatMap((id) => tokens(labels[id] || id))),
}));

// Plural and singular forms should find each other: "agents" and "agentic", "notes" and "note".
const stem = (word) => (word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);
const matches = (word, query) => {
  const root = stem(query);
  return word === query || stem(word) === root || (root.length > 2 && word.startsWith(root));
};

/** Keyword search over this site's own content. Returns ranked results and the term ids they matched. */
export function searchSite(input, limit = 4) {
  const query = tokens(input);
  if (!query.length) return { results: [], termIds: [] };
  const results = documents
    .map((doc) => {
      let score = 0;
      let covered = 0;
      query.forEach((q) => {
        const inTitle = [...doc.titleWords].some((word) => matches(word, q)) ? 4 : 0;
        const inTerms = [...doc.termWords].some((word) => matches(word, q)) ? 3 : 0;
        const inText = Math.min(doc.words.filter((word) => matches(word, q)).length, 3);
        if (inTitle + inTerms + inText) covered += 1;
        score += inTitle + inTerms + inText;
      });
      return { ...doc, score: score * (covered / query.length) };
    })
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ id, title, kind, to, href, terms: termIds }) => ({ id, title, kind, to, href, termIds }));
  const direct = terms.filter((term) => tokens(term.label).some((word) => query.some((q) => matches(word, q)))).map((term) => term.id);
  const termIds = [...new Set([...direct, ...results.slice(0, 2).flatMap((r) => r.termIds)])].filter((id) => labels[id]).slice(0, 7);
  return { results, termIds };
}
