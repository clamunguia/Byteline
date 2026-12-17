# header

Loads the `/nav` fragment (or the `nav` metadata) and builds the header.

## Nav document

Sections, separated by section breaks:

1. **Utility links** (optional): a list, e.g. "Daily newsletter", "RSS". Today's date is added by JavaScript.
2. **Brand:** a link ("Byteline"); CSS adds the rust dot.
3. **Sections:** a list of links; the link matching the current path gets `aria-current="page"`.
4. **Tools:** `:search:` linking to `/search` (a round icon button) and a bold link (the Subscribe button).

With three sections, there is no utility bar.

## Behaviour

Menu button and collapsible navigation below 900 px (Escape closes it). The header's height is reserved by `--nav-height`, so it never shifts the page. The article template hides the utility bar and highlights the article's section (`is-current-section`).
