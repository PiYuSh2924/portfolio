# Portfolio

My personal site: https://piyush2924.github.io/portfolio/

A quiet, single-page site. The introduction stays on the left while the content scrolls on the right: a short about, my four live projects with how each one works, a skill tree, and smaller repositories.

The skill tree lists every skill by area. The dots count the projects that use it, open a skill to see which ones, or pick a project to highlight the skills it used.

## Run it locally

There is no build step. Serve the folder with any static server, for example:

```sh
python -m http.server 8000
```

Then open http://localhost:8000/. Opening `index.html` straight from disk will not work, because browsers block ES modules on `file://`.

## Editing the skill tree

Everything the tree shows lives in `js/data.js`:

- `disciplines`: the six groups.
- `projects`: each project, with its live and code links. `featured: true` ones also have a write-up in `index.html`.
- `skills`: each skill, its discipline, and the ids of the projects that used it. That list is the evidence, and it decides how many dots the skill gets. Mark skills learned in class with `coursework: true`.

After editing `data.js`, run:

```sh
node scripts/prerender.mjs
```

It writes the skill tree, the project picker and the structured data (JSON-LD) into `index.html`, so search engines and visitors without JavaScript see everything.

Deep links: `#skill=typescript` opens that skill, `#project=terrella` highlights a project's skills.

## Files

- `index.html`: the page and all written content
- `css/styles.css`: styles, light and dark themes
- `js/app.js`: the theme switch, the section route and the skill tree
- `js/data.js`: skills, projects and disciplines
- `js/render.js`: turns the data into HTML and JSON-LD, used by the page and by the prerender script
- `scripts/prerender.mjs`: writes that HTML into `index.html`
- `assets/img/`: project screenshots, as JPG and WebP
- `assets/og.jpg`: the preview image shown when the link is shared
- `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`: GitHub Pages and search engine files

## License

MIT
