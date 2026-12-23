<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project rules

Follow these for every change.

## Ways of working

- Do not commit or push unless the owner asks.
- Make the smallest complete change. Add no file, dependency, abstraction or option that nothing uses yet.
- Ask before deleting something that is not clearly unused, or installing a new package.
- The repo holds code and what the code needs. No plans, specs, notes, backups or scratch files.
- Before saying a change is done, run the `validate` script and make it pass. Say what you did not test.
- Use the package manager whose lockfile is in the repo.

## Folders

| Folder | Holds |
| --- | --- |
| `src/app` | Routes and their server actions. Files used by one route go in a `_components` folder beside it |
| `src/components` | UI used by more than one route |
| `src/config` | Settings values and environment checks |
| `src/lib` | Small helpers with no business rules |
| `src/styles`, `src/types` | CSS and type fixes |
| `tests` | All tests, mirroring `src` |

Add a folder under `src` only when there is code for it, named after what it does (`auth`, `db`, `content`).

## Code

- Pages and layouts are Server Components. Add `"use client"` only on the smallest part that needs the browser.
- Read data in Server Components and change it through Server Actions. Add `src/app/api` only when something outside the site has to call it.
- `cacheComponents` is on. Cache with `"use cache"`, `cacheLife` and `cacheTag`, call `updateTag` after a change, and wrap data that must be fresh in `<Suspense>`.
- No hard-coded settings in logic: put limits, durations, paths, sizes and site details in `src/config`. Wording and styles stay with their screen.
- Files that tests or `next.config.ts` load import each other by relative path with the `.ts` extension. Elsewhere use `@/`.
- Comment only why, when the code cannot show it. Keep comments about security and data loss.
- New logic gets a test in `tests` (`node:test`), written before the code.

## Security

- Treat all input as hostile and validate it on the server. Judge uploads by their bytes.
- A Server Action is a public endpoint: check who is calling inside each one.
- Secrets stay in untracked env files and the host. `.env.example` lists names only.
- Do not show error details to visitors.
- Keep the headers in `next.config.ts`. Widen the Content-Security-Policy only for a host you need.
- Put JSON-LD on the page with `toJsonLd`.

## SEO and accessibility

- Site name, description, URL and share image come from `src/config/site.ts`. `public/site.webmanifest` repeats the name and colours, so keep it in step.
- Every public page has its own title, description and canonical URL, and is listed in `sitemap.ts`. A page that sets `openGraph` must include the image and site name again.
- Use semantic HTML, label every field, keep focus visible and respect reduced motion.
