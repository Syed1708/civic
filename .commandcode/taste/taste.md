# Taste

- Never add the `Co-authored-by: CommandCodeBot <noreply@commandcode.ai>` trailer to commit messages — stated as a standing rule after asking for it to be stripped and the commit amended. Confidence: 0.95
- Prefers a rich-text (WYSIWYG) editor over Markdown for authored content such as theory pages — store sanitized HTML and render it directly rather than raw Markdown. Confidence: 0.9
- Wants a written plan first, then implementation in small sequential phases ("create a proper plan first, then we will apply one by one") — do one step/phase at a time and stop for confirmation rather than shipping everything at once. Confidence: 0.7
- Judges work as done only when it is verified against the running app (page actually renders/behaves correctly, no console warnings), not when typecheck and the test suite pass — repeatedly pushed back with "not perfect yet, check it again" after green checks. Confidence: 0.6
- Expects records created together in one form submission (e.g. a question plus its second part) to be treated as one unit everywhere: everything saved in that batch must reappear together on the edit screen, and the admin list must show a single entry with one canonical edit URL — never one row/link per stored row, and never narrowed to the row whose link was clicked or grouped by pre-existing sibling data. Confidence: 0.7
