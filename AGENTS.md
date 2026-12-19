# veronicanacci.com

Veronica Nacci's personal site. Plain static HTML/CSS/JS, no build step,
served by GitHub Pages from `master` at the repo root.

## Deploying

- **A push to `master` publishes the live site** within a minute or two.
  For anything bigger than a typo, work on a branch, preview locally, then merge.
- Preview: `python3 -m http.server 8000` in the repo root, open http://localhost:8000.
- Keep the `CNAME` file (it holds the custom domain).

## Files

- `index.html`: all content. Hero (sunset, title, tagline), then the
  "desktop" of Win95-style windows: `#about` (about_me.txt), `#languages`,
  `#art` (gallery.exe) in the left column; `#career` (career.log) and
  `#research` (research.exe) in the right. Each window is a
  `<section class="win" data-title="…">` with a `.titlebar`; the taskbar
  buttons are generated from these, so a new window needs no JS changes.
- `style.css`: palette in `:root` (`--pink`, `--cyan`, `--mint`, `--lilac`,
  `--butter`, `--night`). Mobile order of windows is set in the
  `@media (max-width: 960px)` block (`order:`).
- `app.js`: the rotating meso-lactide molecule (canvas), window
  minimise/close, taskbar, Start menu, "Pause visuals", clock.
- Fonts: Orbitron (chrome title), Mr Dafoe (neon script), VT323 (pixel text),
  from Google Fonts.

## Rules

- This repo is public. Never commit personal email addresses, phone numbers,
  home addresses, or private photos.
- Respect `prefers-reduced-motion`: new animations go under the existing
  reduced-motion rule and the `.still` pause class.
- Check desktop (1440 px) and phone (390 px) widths before merging.
