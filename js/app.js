// Small enhancements on top of a page that already works without JavaScript:
// the theme switch, the section route in the sidebar, and the skill tree.

import { skills } from './data.js';
import { treeHTML, projectOptionsHTML } from './render.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Theme: follow the system until the visitor picks one, then remember it.
$('#theme')?.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch {}
});

// Sidebar route: mark the section you're reading.
const navLinks = $$('.route a');
const sections = navLinks.map((a) => $(a.getAttribute('href')));
function markSection() {
  const y = innerHeight * 0.35;
  let current = 0;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= y) current = i; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
  navLinks.forEach((a, i) => a.setAttribute('aria-current', String(i === current)));
}
addEventListener('scroll', markSection, { passive: true });
addEventListener('resize', markSection);
markSection();

// Skill tree.
const tree = $('#tree');
const picker = $('#picker');
const branches = $('.branches', tree);
if (!$('.leaf', branches)) branches.innerHTML = treeHTML();
if (picker && !picker.options.length) picker.innerHTML = projectOptionsHTML();

// Open a leaf to see which projects used the skill.
branches.addEventListener('click', (e) => {
  const btn = e.target.closest('.leaf-btn');
  if (!btn) return;
  const open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  $('#' + btn.getAttribute('aria-controls')).hidden = !open;
});

// Highlight the skills one project used.
function highlight(pid) {
  tree.classList.toggle('is-filtered', !!pid);
  $$('.branch', tree).forEach((b) => {
    let any = false;
    $$('.leaf', b).forEach((leaf) => {
      const lit = !!pid && leaf.dataset.projects.split(' ').includes(pid);
      leaf.classList.toggle('is-lit', lit);
      any ||= lit;
    });
    b.classList.toggle('has-lit', any);
  });
}
picker?.addEventListener('change', () => highlight(picker.value));

// Old links into the skill map (#skill=..., #project=...) still land somewhere useful.
function fromHash() {
  const m = location.hash.match(/^#(skill|project)=([\w-]+)$/);
  if (!m) return;
  const [, kind, id] = m;
  if (kind === 'project') {
    picker.value = id;
    highlight(id);
    tree.scrollIntoView({ block: 'start' });
    return;
  }
  if (!skills.some((s) => s.id === id)) return;
  const leaf = $('#skill-' + id);
  $$('.leaf.is-target').forEach((l) => l.classList.remove('is-target'));
  leaf.classList.add('is-target');
  const btn = $('.leaf-btn', leaf);
  btn.setAttribute('aria-expanded', 'true');
  $('#used-' + id).hidden = false;
  leaf.scrollIntoView({ block: 'center' });
  btn.focus({ preventScroll: true });
}
addEventListener('hashchange', fromHash);
fromHash();
