<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Munshi Frontend Design System & Engineering Rules

All frontend modifications must strictly follow [DESIGN.md](file:///DESIGN.md):
- Aesthetic: Quiet Editorial Utility. Warm neutral surfaces (`#F7F6F2`, `#FFFFFF`), deep ink (`#25231F`), restrained terracotta accent (`#B66B45`).
- The document is the product. Never replace the document-first canvas with a chatbot or generic AI dashboard.
- Typography: Editorial serif (Newsreader) for display/headings, clean sans (DM Sans / Inter) for interface, and preserved Noto Sans Indic script font fallbacks.
- Spacing: 4px base (4, 8, 12, 16, 20, 24, 32, 40, 48, 64px).
- Tailwind CSS v4: Use `@theme` tokens in `src/app/globals.css`. Never introduce arbitrary one-off hex colors.
- Maintain all 4 document layouts (letter, email, prose, verse) and backend contracts intact.
- Keep print stylesheets functional (only the document paper prints).

