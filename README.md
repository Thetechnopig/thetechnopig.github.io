# thetechnopig.github.io

My personal portfolio, served by GitHub Pages at https://thetechnopig.github.io.

It's plain HTML, CSS and JavaScript, with no build step. Push to `main` and Pages publishes it.

## Editing

- **Content** lives in `index.html`. Projects, the About section, the LinkedIn link and the résumé link (`#`) are still placeholders.
- **Projects:** copy an `<article class="card">` block. To use a screenshot, put it in `assets/images/` and replace the number inside `.card-thumb` with `<img src="./assets/images/shot.png" alt="">`.
- **Résumé:** add `assets/resume.pdf` and change the Résumé button's `href="#"` to `./assets/resume.pdf`.
- **Colours** are CSS variables at the top of `assets/css/style.css`. There's one set for light mode and one for dark.
- **Favicon:** edit the initials in `favicon.svg`.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
