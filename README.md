# Portfolio

My personal site: https://piyush2924.github.io/portfolio/

The centrepiece is a skill map. My projects run down the middle as a trunk, every skill branches off to the side under its discipline, and a line means a project used that skill. Pick anything and a breadth-first search spreads out from it, lighting up the work and the skills connected to it. The same data is also shown as a plain tree and as an evidence chart (one square per project that used a skill, instead of self-ratings).

Below the map are write-ups of my four live projects, smaller repositories, and a short about section.

## Run it locally

There is no build step. Serve the folder with any static server, for example:

```sh
python -m http.server 8000
```

Then open http://localhost:8000/. Opening `index.html` straight from disk will not work, because browsers block ES modules on `file://`.

## Editing the skill map

Everything the map shows lives in `js/data.js`:

- `disciplines`: the six groups.
- `projects`: each project, with its live and code links. `featured: true` ones also have a write-up in `index.html`.
- `skills`: each skill, its discipline, and the ids of the projects that used it. That list is the evidence, and it decides the size of the dot. Mark skills learned in class with `coursework: true`.

After editing `data.js`, run:

```sh
node scripts/prerender.mjs
```

It writes the skill tree, the skill list under each project and the structured data (JSON-LD) into `index.html`, so search engines and visitors without JavaScript see the same content as the interactive map.

Deep links work for any node: `#skill=typescript`, `#project=terrella`, `#discipline=web`.

## Files

- `index.html`: the page and all written content
- `css/styles.css`: styles, light and dark themes
- `js/app.js`: the graph, the search animation, views, filters and theme switch
- `js/data.js`: skills, projects and disciplines
- `js/render.js`: turns the data into HTML and JSON-LD, used by the page and by the prerender script
- `scripts/prerender.mjs`: writes that HTML into `index.html`
- `assets/img/`: project screenshots, as JPG and WebP
- `assets/og.jpg`: the preview image shown when the link is shared
- `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`: GitHub Pages and search engine files

## License

MIT
