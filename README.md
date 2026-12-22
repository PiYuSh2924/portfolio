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

Deep links work for any node: `#skill=typescript`, `#project=terrella`, `#discipline=web`.

## Files

- `index.html`: the page and all written content
- `css/styles.css`: styles, light and dark themes
- `js/app.js`: the graph, the search animation, views, filters and theme switch
- `js/data.js`: skills, projects and disciplines
- `assets/img/`: project screenshots

## License

MIT
