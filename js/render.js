// Pure functions that turn data.js into HTML strings. The page uses them at
// runtime, and scripts/prerender.mjs uses them to write the same markup into
// index.html so the content is there before any JavaScript runs.

import { person, disciplines, projects, skills } from './data.js';

export const SITE = 'https://piyush2924.github.io/portfolio/';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
export const discName = Object.fromEntries(disciplines.map((d) => [d.id, d.name]));
export const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));
export const skillsFor = (pid) => skills.filter((s) => s.projects.includes(pid));

export const evLabel = (s) => s.everywhere ? 'every repository' : s.coursework && !s.projects.length ? 'coursework'
  : s.coursework ? 'coursework, ' + plural(s.projects.length, 'project') : plural(s.projects.length, 'project');

const allOn = { discs: new Set(disciplines.map((d) => d.id)), showProjects: true, showCoursework: true };

// The tree view: every skill grouped by discipline, with the projects that used it.
export function treeHTML(opts = allOn) {
  const { discs, showProjects, showCoursework } = opts;
  return disciplines.filter((d) => discs.has(d.id)).map((d) => {
    const list = skills.filter((s) => s.disc === d.id && (showCoursework || !s.coursework));
    return `<section class="tree-group" aria-labelledby="tree-${d.id}">
  <h3 id="tree-${d.id}">${esc(d.name)} <small>${plural(list.length, 'skill')}</small></h3>
  <ul>${list.map((s) => `
    <li class="tree-skill" data-key="skill:${s.id}"><a class="tree-name" href="#skill=${s.id}">${esc(s.name)}</a> <span class="meta">${evLabel(s)}</span>${s.projects.length && showProjects ? `
      <ul>${s.projects.map((id) => `<li><a href="#project-${id}">${esc(projectById[id].name)}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}
  </ul>
</section>`;
  }).join('\n') || '<p class="ev-note">Every discipline is switched off. Turn one back on above.</p>';
}

// The discipline filter buttons above the map.
export function discFiltersHTML() {
  return disciplines.map((d) => `<button type="button" class="chip" data-disc="${d.id}" aria-pressed="true"><span class="dot"></span>${esc(d.name)}</button>`).join('');
}

export function chipsHTML(pid) {
  return skillsFor(pid).map((s) => `<li><a href="#skill=${s.id}">${esc(s.name)}</a></li>`).join('');
}

// Structured data for search engines: the page, the person and the projects.
export function jsonLd() {
  const personId = SITE + '#person';
  const langs = new Set(skills.filter((s) => s.disc === 'lang').map((s) => s.id));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': SITE + '#page',
        url: SITE,
        name: 'Piyush Sharma, software engineer portfolio',
        inLanguage: 'en',
        dateModified: '2026-12-22',
        mainEntity: { '@id': personId },
        primaryImageOfPage: SITE + 'assets/og.jpg',
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: person.name,
        url: SITE,
        jobTitle: 'M.Tech student and software engineer',
        description: 'Software engineer and M.Tech student at MANIT Bhopal. Builds search and planning systems, 3D web apps and browser games.',
        sameAs: ['https://github.com/PiYuSh2924', 'https://www.linkedin.com/in/piyush-sharma-6a8541262/'],
        affiliation: {
          '@type': 'CollegeOrUniversity',
          name: 'Maulana Azad National Institute of Technology, Bhopal',
          alternateName: 'MANIT Bhopal',
          url: 'https://www.manit.ac.in/',
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'VIT Bhopal University',
          url: 'https://vitbhopal.ac.in/',
        },
        knowsAbout: skills.map((s) => s.name),
      },
      {
        '@type': 'ItemList',
        name: 'Projects by Piyush Sharma',
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'SoftwareSourceCode',
            name: p.name,
            description: p.short,
            url: p.live || p.code,
            codeRepository: p.code,
            programmingLanguage: skillsFor(p.id).filter((s) => langs.has(s.id)).map((s) => s.name),
            [p.contributed ? 'contributor' : 'author']: { '@id': personId },
          },
        })),
      },
    ],
  };
}
