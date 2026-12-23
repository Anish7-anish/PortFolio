# Design: Embedding space

Audience: hiring managers and engineering leads looking for an AI engineer. Job of the site: show what Anish builds, then get them to make contact.

## Concept (the one memorable thing)
**The cursor is a query vector.** One persistent canvas (`VectorField`) sits behind every route: points are real terms from Anish's work, clustered by topic. The pointer retrieves its nearest neighbours; lines and labels light up. On route change the same points travel to a new formation. Glass panels sit over the field, so the glass always has something real to refract. Everything else stays quiet.

Inspired by the restraint of mitchellsparrow.com (one figure, one line, one accent). Do NOT reuse its circle portrait, typed line, spaced caps headings, card carousel or teal home button.

## Colour (tokens in src/styles/tokens.css, never raw hex in components)
Cream white is the site (the owner's choice). Light (default): cream #FBF8F1, raised #FFFDF8, ink #1A1813, muted #625B4C, cobalt #2346E0 (action, retrieved), slate #565F7D (points, diagrams).
Dark (optional toggle): espresso #17150F, ink #F8F2E4, muted #BDB39C, cobalt light #9DB3FF, slate light #B3BCD8.
Cobalt means "retrieved" or "primary action". Two soft lights, cool blue top right and faint peach below, drift behind the points so the glass has something to refract. They stay pale; cream dominates.

## Type
Hanken Grotesk variable, set light: sleek, not heavy. Name 380, h1/h2 420, h3 480, body 400 at 17px/1.6, labels 500 to 560. Display tracking about -0.042em. Weight is the type idea: hero name letters gain weight near the cursor. Sentence case everywhere.

## Layout
`.wrap` (1180px max, fluid gutters) on every section, left aligned, equal edges. Vary structure per page; do not chop everything into identical cards.

## Glass
`<Glass>` only for things that float over the field: nav, search, contact form, project panels. Never glass inside glass. Text on glass must pass AA over the brightest field state.

## Motion
- Tokens: --ease-out, --ease-in-out, --t-press 140ms, --t-ui 220ms, --t-pane 320ms.
- Page change (src/ui/PageTransition.js): ten panes of ribbed glass rise from where the visitor clicked, the route swaps behind them, they lift away and the new page settles. The field re-forms at the same time. About 1s; instant when reduced.
- No fade-up on every section. No tilt on text panels beyond 3deg. transform/opacity only.
- Hover motion gated by (hover:hover) and (pointer:fine). Reduced motion: field static, no smoothing, no transforms, opacity only. Key CSS off `[data-motion="reduced"]` and JS off `useReducedMotionSetting()` from src/ui/motionPreference.js, never the media query directly, because visitors can override the system setting on the site.

## Copy
Plain, first person, specific. No invented metrics, clients or quotes. No all-caps labels, eyebrows above headings, middle-dot meta strings, em dashes, arrows in buttons, single highlighted words in headings, or 01/02/03 numbering.
