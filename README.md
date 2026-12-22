# thetechnopig.github.io

My personal portfolio, served by GitHub Pages at https://thetechnopig.github.io.

It's plain HTML, CSS and JavaScript, with no build step. Push to `main` and Pages publishes it.

## Editing

- **Content** lives in `index.html`. Projects, the About section, the LinkedIn link and the résumé link (`#`) are still placeholders.
- **Projects:** copy an `<article class="card">` block. To use a screenshot, put it in `assets/images/` and replace the number inside `.card-thumb` with `<img src="./assets/images/shot.png" alt="">`.
- **Résumé:** add `assets/resume.pdf` and change the Résumé button's `href="#"` to `./assets/resume.pdf`.
- **Colours** are CSS variables at the top of `assets/css/style.css`. There's one set for light mode and one for dark.
- **Favicon:** edit the initials in `favicon.svg`.

## Party mode (HTML-in-Canvas)

`assets/js/canvas.js` uses the [HTML-in-Canvas](https://github.com/WICG/html-in-canvas) API (Chrome and Edge 157 and later). It moves the page into a full-screen WebGL canvas and draws it through a shader. The further down you scroll, the stranger the page gets: uncanny over the projects, a rave at About, and a full festival at the finale.

- **Other browsers:** Firefox, Safari and older Chrome get the plain HTML page, as do visitors with "reduce motion" turned on.
- **Calm mode:** the button in the bottom-right corner switches the effects off and remembers the choice.
- **Beat:** "Drop the beat" plays a 128 BPM beat made with Web Audio. It never plays on its own.
- **Tuning:** to tune the effects, edit the shader (`FS`) in `canvas.js`. `uStage` holds the strength of each stage (uncanny, rave, party), from 0 to 1.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
