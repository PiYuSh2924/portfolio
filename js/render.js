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

const dots = (s) => s.everywhere ? '<span class="ev ev-text">every repo</span>'
  : !s.projects.length ? '<span class="ev ev-text">coursework</span>'
  : `<span class="ev" aria-hidden="true">${'<i></i>'.repeat(Math.min(s.projects.length, 4))}</span>`;

// The skill tree: one branch per discipline, one leaf per skill. Each leaf
// can open to show the projects that used it.
export function treeHTML() {
  return disciplines.map((d) => {
    const list = skills.filter((s) => s.disc === d.id);
    return `<section class="branch" aria-labelledby="branch-${d.id}">
  <h3 id="branch-${d.id}">${esc(d.name)}</h3>
  <ul>${list.map((s) => `
    <li class="leaf${s.coursework && !s.projects.length ? ' is-coursework' : ''}" id="skill-${s.id}" data-skill="${s.id}" data-projects="${s.projects.join(' ')}">
      <button type="button" class="leaf-btn" aria-expanded="false" aria-controls="used-${s.id}"><span class="leaf-name">${esc(s.short || s.name)}</span>${dots(s)}<span class="visually-hidden">, ${evLabel(s)}</span></button>
      <p class="leaf-used" id="used-${s.id}" hidden>${s.projects.length
        ? (s.short ? esc(s.name) + '. ' : '') + 'Used in ' + s.projects.map((id) => `<a href="#project-${id}">${esc(projectById[id].name)}</a>`).join(', ') + '.'
        : s.everywhere ? 'Used in every repository here.' : 'Learned in coursework, not yet in a public project.'}</p>
    </li>`).join('')}
  </ul>
</section>`;
  }).join('\n');
}

// Options for the "skills used by" picker above the tree.
export function projectOptionsHTML() {
  return '<option value="">Every project</option>' + projects.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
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
