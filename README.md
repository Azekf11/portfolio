# Portfolio

Personal site of Anh-Vu Ta: projects around markets, data and applied AI.

Static site built with [Astro](https://astro.build), hosted on Vercel. Every push to `main` is
deployed automatically.

The site looks like a small retro computer: file icons on a teal desktop are the navigation,
each section opens as a window (`about.txt`, `projects/`, `skills.txt`, `contact.txt`), and
each project has its own window at `/projects/<id>/`.

## Add or edit a project

All projects live in [`src/data/projects.json`](src/data/projects.json). See
[docs/ADD_A_PROJECT.md](docs/ADD_A_PROJECT.md).

## Run locally

Requires Node 22.23.4 or later (Astro's own minimum).

```bash
npm ci
npm run dev        # http://localhost:4321
npm run build      # static output in dist/
npm test           # Playwright tests against a local build
BASE_URL=https://your-live-url npm test   # same tests against the live site
```

## Layout

```
src/data/projects.json     projects shown on the site
src/data/site.json         name, role, themes, bio, skills (grouped), contact links
src/assets/projects/       project screenshots (converted to AVIF/WebP at build time)
src/layouts/Desktop.astro  desktop icons, windows area, taskbar
src/components/            Window, icons, project list, skills, contact
src/pages/                 desktop (/), about, projects, projects/[id], skills, contact, 404, robots.txt
src/scripts/client.ts      theme toggle, explorer tabs, close/restore of desktop windows
scripts/make-images.mjs    favicon and 1200×630 preview image
tests/                     Playwright tests
```
