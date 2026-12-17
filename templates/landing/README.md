# landing template

Pages with `Template: landing`. `loadTemplate()` (`scripts/scripts.js`) loads `landing.css` and `landing.js` only on these pages; all CSS is scoped under `body.landing`.

- **CSS:** section layouts chosen with `Section Metadata → Style`: `lead` (lead story beside Latest), `stories` (title row + cards), `split` (Most read beside the opinion panel).
- **JS:** names each section with a heading as a region for screen readers, and adds the section name as hidden text to short links ("See more top stories").
