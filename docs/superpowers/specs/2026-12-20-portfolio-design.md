# Personal portfolio site — design

## Intent
Replace the VOID Foxhole regiment site at thetechnopig.github.io with a personal
portfolio. The owner chose to erase VOID entirely and start fresh.

## Goals
- One fast, responsive page served by GitHub Pages as-is (no build step).
- Sections: Hero (name, tagline, GitHub/email/résumé buttons), Projects (3–6 cards:
  image, blurb, tech tags, live + code links), About (paragraph + skills), Contact.
- Dark/light toggle, respects system preference, remembers choice.
- Placeholder content clearly marked so the owner can swap in real details.

## Non-goals
- No framework, bundler, CMS or blog.
- No reuse of the VOID/Unigine template styling or assets.

## Approaches
1. **Plain HTML/CSS/JS (picked)** — zero tooling, Pages serves directly, easy to edit.
2. Jekyll theme — Pages builds it natively, but adds Liquid/config to learn for one page.
3. React/Vite/Astro — needs a build + Actions deploy; overkill for a single page.

## Decisions (builder's calls)
- Files: `index.html`, `assets/css/style.css`, `assets/js/main.js`, `assets/images/`,
  `favicon.svg`, `README.md`. All VOID pages, CSS, JS, images, `index.txt`,
  `style-guide.md`, `readme-images/` removed.
- Fonts: system font stack (no external requests). Icons: inline SVG.
- Project data lives directly in HTML for easy editing.
