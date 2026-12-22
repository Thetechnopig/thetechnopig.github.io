/*
 * HTML-in-Canvas party mode.
 *
 * In browsers that support HTML-in-Canvas (Chrome/Edge 157+), the whole page
 * is moved into a full-screen WebGL canvas and drawn through a shader. The
 * further you scroll, the stranger it gets:
 *   top      -> looks like a normal portfolio
 *   projects -> uncanny: wobble, colour drift, glitches
 *   about    -> rave: RGB split and scanlines pulsing to the beat, lasers
 *   party    -> full festival: laser fans, spotlights, confetti, crowd
 *
 * Everywhere else (and with "reduce motion" on) the page stays plain HTML.
 * The page's text stays real DOM, so links, selection and screen readers work.
 *
 * API: https://github.com/WICG/html-in-canvas (content="drawable",
 * drawable, paint event, texElementSubImage2D, updateElementGeometry).
 */
(() => {
  "use strict";

  const BPM = 128;
  const page = document.getElementById("page");
  const calmBtn = document.querySelector(".calm-toggle");
  const dropBtn = document.querySelector(".drop-btn");

  // ---------------------------------------------------------------- beat
  // A small synth made with Web Audio, so no music files are needed.
  // Only starts when the visitor presses "Drop the beat".
  const audio = (() => {
    let ctx = null, master = null, timer = null, nextBeat = 0, beatNo = 0, startAt = 0;
    const spb = 60 / BPM;
    const bassNotes = [41.2, 41.2, 49.0, 36.7]; // E1 E1 G1 D1, one per bar

    const noise = () => {
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    };
    let noiseBuf = null;

    const kick = (t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.4);
    };
    const hat = (t, open) => {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000;
      g.gain.setValueAtTime(open ? 0.25 : 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.18 : 0.05));
      s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.2);
    };
    const bass = (t, hz) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = hz * 2;
      f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(200, t + spb / 2);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + spb / 2);
      o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + spb / 2 + 0.05);
    };
    const stab = (t, hz) => {
      // a short detuned chord on the off-beat, every other bar
      [1, 1.26, 1.5].forEach((r, i) => [-7, 7].forEach((det) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = "sawtooth"; o.frequency.value = hz * 8 * r; o.detune.value = det;
        f.type = "lowpass"; f.frequency.value = 2400;
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.3);
      }));
    };

    const schedule = () => {
      while (nextBeat < ctx.currentTime + 0.2) {
        const bar = Math.floor(beatNo / 4), inBar = beatNo % 4, hz = bassNotes[bar % 4];
        kick(nextBeat);
        hat(nextBeat + spb / 2, true);
        hat(nextBeat + spb / 4, false); hat(nextBeat + (3 * spb) / 4, false);
        bass(nextBeat + spb / 2, hz);
        if (bar % 2 === 1 && inBar === 1) stab(nextBeat + spb / 2, hz);
        nextBeat += spb; beatNo++;
      }
    };

    return {
      get playing() { return !!timer; },
      // beats since the music started, for syncing the visuals
      beat() { return timer ? (ctx.currentTime - startAt) / spb : null; },
      start() {
        ctx ??= new AudioContext();
        ctx.resume();
        noiseBuf ??= noise();
        master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
        startAt = nextBeat = ctx.currentTime + 0.05; beatNo = 0;
        timer = setInterval(schedule, 50); schedule();
      },
      stop() {
        clearInterval(timer); timer = null;
        if (master) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.05); master = null; }
      },
    };
  })();

  const setDrop = (on) => {
    if (!dropBtn) return;
    dropBtn.setAttribute("aria-pressed", String(on));
    dropBtn.textContent = on ? "■ Stop the beat" : "▶ Drop the beat";
  };
  dropBtn?.addEventListener("click", () => {
    if (audio.playing) { audio.stop(); setDrop(false); }
    else { audio.start(); setDrop(true); }
  });

  // ---------------------------------------------------------- support check
  const supported =
    page &&
    "drawElementImage" in CanvasRenderingContext2D.prototype &&
    typeof WebGL2RenderingContext !== "undefined" &&
    "texElementSubImage2D" in WebGL2RenderingContext.prototype &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!supported) return;

  // ------------------------------------------------------------ canvas setup
  const canvas = document.createElement("canvas");
  canvas.className = "canvas-fx";
  canvas.setAttribute("content", "drawable");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return;

  page.parentNode.insertBefore(canvas, page);
  canvas.appendChild(page);
  page.setAttribute("drawable", "");
  document.documentElement.classList.add("canvas-mode");

  // The canvas is fixed to the viewport, so a spacer gives the document its
  // scroll height; we draw the slice of the page that's in view.
  const spacer = document.createElement("div");
  spacer.setAttribute("aria-hidden", "true");
  canvas.after(spacer);
  new ResizeObserver(() => { spacer.style.height = page.offsetHeight + "px"; }).observe(page);

  // ------------------------------------------------------------- shaders
  const VS = `#version 300 es
  in vec2 p; out vec2 vUv;
  void main() { vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uPage;
  uniform vec2 uRes;       // canvas size in px
  uniform float uTime;     // seconds
  uniform float uBeat;     // beats (fractional)
  uniform vec3 uStage;     // uncanny, rave, party (0..1 each)
  uniform float uDark;     // 1 when the page is in dark mode

  #define PI 3.14159265

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  vec3 hue(float h) { return clamp(abs(fract(h + vec3(0., 2./3., 1./3.)) * 6. - 3.) - 1., 0., 1.); }
  vec3 page(vec2 uv) { return texture(uPage, uv).rgb; }  // uv: 0,0 = top left
  float lumAt(vec2 uv) { return dot(page(uv), vec3(.299, .587, .114)); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // a laser beam from origin o pointing along angle a
  float beam(vec2 p, vec2 o, float a, float w) {
    vec2 d = vec2(sin(a), cos(a));
    vec2 v = p - o;
    float along = dot(v, d);
    float dist = abs(v.x * d.y - v.y * d.x);
    return along > 0. ? exp(-dist * w) * smoothstep(1.6, .1, along) : 0.;
  }

  // packed foam cells: x = distance to nearest bubble centre, y = to the
  // second nearest, z = id of the nearest; rel = offset from that centre.
  vec3 cells(vec2 p, float t, out vec2 rel) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 9., d2 = 9., id = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y), o = hash2(i + g);
      o = .5 + .38 * sin(t * .6 + 6.2831 * o);
      vec2 r = f - g - o;
      float d = length(r);
      if (d < d1) { d2 = d1; d1 = d; id = hash(i + g); rel = r; } else if (d < d2) d2 = d;
    }
    return vec3(d1, d2, id);
  }

  // one foam bubble: soft round shading, pale wall, glossy highlight
  vec2 foamBubble(vec3 c, vec2 rel) {
    float r = (c.x + c.y) * .5;                 // this bubble's radius
    vec2 v = rel / r;                          // -1..1 across the bubble
    float body = sqrt(max(0., 1. - dot(v, v)));
    float gloss = smoothstep(.45, 0., length(v - vec2(-.32, .38)));
    return vec2(body, gloss);
  }

  void main() {
    float s1 = uStage.x, s2 = uStage.y, s3 = uStage.z;
    float night = smoothstep(0., .35, s3);       // lights go off early in the party
    float ph = fract(uBeat);
    float pulse = exp(-ph * 5.);                 // kick envelope
    vec2 asp = vec2(uRes.x / uRes.y, 1.);
    vec2 p = vec2(vUv.x * asp.x, vUv.y);          // aspect-correct, y up
    vec2 uv = vec2(vUv.x, 1. - vUv.y);            // page coords, 0 at top

    // -- floating soap bubbles (party): found first so they can bend the page
    vec3 bubbleCol = vec3(0.); float bubbleA = 0.;
    for (int l = 0; l < 2; l++) {
      float fl = float(l), sc = 5. - fl * 1.8;   // bubbles per screen height
      vec2 q = p * sc;
      q.y -= uTime * (.18 + fl * .1) * sc;       // rise
      vec2 cell = floor(q), f = fract(q) - .5;
      float r = hash(cell + fl * 31.);
      if (r < .45) continue;
      vec2 c = (hash2(cell + 5.) - .5) * .35 + vec2(.06 * sin(uTime * 1.3 + r * 9.), 0.);
      float rad = .18 + .2 * hash(cell + 2.);
      vec2 v = (f - c) / rad;
      float d = length(v);
      if (d < 1.) {
        float a = s3 * smoothstep(1., .96, d);
        // lens: magnify what's behind the bubble
        // (p is aspect-corrected with y up; page uv has y down)
        uv -= vec2(v.x / asp.x, -v.y) * (1. - d * d) * rad / sc * .12 * a;
        float rim = smoothstep(.7, 1., d);
        vec3 film = hue(d * 1.6 + uTime * .2 + r * 3. + v.y * .5);   // thin-film colours
        float spec = smoothstep(.22, .0, length(v - vec2(-.38, .42)));
        bubbleCol += (film * rim * .8 + vec3(spec)) * a;
        bubbleA = max(bubbleA, (rim * .5 + spec) * a);
      }
    }

    // -- distortion ------------------------------------------------------
    // uncanny: slow breathing and a wavy wobble (fades out at the party)
    float wob = s1 * (1. - night);
    uv = (uv - .5) * (1. - .006 * wob * sin(uTime * 1.3)) + .5;
    uv.x += wob * .003 * sin(uv.y * 28. + uTime * 2.1);
    uv.y += wob * .002 * sin(uv.x * 19. - uTime * 1.7);
    // beat zoom from the rave onwards
    uv = (uv - .5) * (1. - (s2 * .012 + s3 * .012) * pulse) + .5;
    // glitch bands: uncanny and rave only, never over the party text
    float band = floor(uv.y * 48.);
    float tick = floor(uTime * (6. + 10. * s2));
    float g = step(1. - (.04 * s1 + .1 * s2) * (1. - night), hash(vec2(band, tick)));
    uv.x += g * (hash(vec2(tick, band)) - .5) * (.05 + .1 * s2);

    // -- sample the page with RGB split ------------------------------------
    float ca = (s1 * .001 + s2 * (.0012 + .0022 * pulse)) * (1. - .9 * night);
    vec2 cdir = vec2(cos(uTime * .7), sin(uTime * .9));
    vec3 col = vec3(page(uv + cdir * ca).r, page(uv).g, page(uv - cdir * ca).b);

    // -- colour treatment --------------------------------------------------
    float lum = dot(col, vec3(.299, .587, .114));
    // uncanny: drain the colour and tint it a sickly teal
    col = mix(col, vec3(lum) * vec3(.86, 1.02, .98), s1 * .55 * (1. - night));
    // rave: hue drift
    vec3 tint = hue(uTime * .08 + uv.y * .3);
    col = mix(col, col * (.4 + 1.2 * tint), s2 * .6 * (1. - night));
    // party: lights off. Light areas of the page flip to dark so text stays
    // crisp and readable, then the text picks up a slow colour gradient.
    vec2 px = 1. / uRes;
    // is this pixel on a light background? Average a wide ring around it,
    // so the mask is smooth and text doesn't leave a ghost of itself.
    float around = 0.;
    for (int k = 0; k < 12; k++) {
      float a = float(k) * PI / 6.;
      around += lumAt(uv + vec2(cos(a), sin(a)) * 24. * px) + lumAt(uv + vec2(cos(a + .26), sin(a + .26)) * 48. * px);
    }
    around /= 24.;
    vec3 raw = page(uv);
    float rawL = dot(raw, vec3(.299, .587, .114));
    vec3 dark = raw + (1. - 2. * rawL) * smoothstep(.5, .72, around);   // only light backgrounds flip
    dark *= mix(vec3(1.), .75 + .5 * hue(uv.x * .4 + uv.y * .3 + uTime * .06), .7);
    col = mix(col, dark * .95, night);

    // scanlines and vignette
    col *= 1. - s2 * .12 * (1. - night) * (.5 + .5 * sin(vUv.y * uRes.y * 1.6));
    vec2 vq = vUv - .5;
    col *= 1. - dot(vq, vq) * (s1 * .9 * (1. - night) + night * .5) * (1. + .15 * sin(uTime * 1.1));

    // -- lights -------------------------------------------------------------
    float sweep = sin(uTime * .9) * .7;
    vec3 lz = vec3(0.);
    lz += vec3(.1, 1., .4) * beam(p, vec2(0., 0.), .45 + sweep, 260.);
    lz += vec3(1., .1, .6) * beam(p, vec2(asp.x, 0.), -.45 - sweep, 260.);
    col += lz * s2 * (.5 + .5 * pulse) * (1. - .5 * night);
    // party: laser fans from the stage, flipping every bar
    float bar = floor(uBeat / 4.);
    vec3 fan = vec3(0.);
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      vec2 o = vec2(asp.x * (.5 + (fi - 3.) * .03), 1.02);
      float a = PI + (fi - 3.) * (.12 + .06 * sin(uTime * 1.3 + bar)) + .25 * sin(uTime * .6 + fi);
      fan += hue(fi / 7. + uTime * .05 + bar * .13) * beam(p, o, a, 340.);
    }
    col += fan * s3 * (.35 + .5 * pulse);
    // stage wash colour that the foam picks up
    vec3 wash = hue(uTime * .04 + p.x * .15);

    // -- foam spray: soft flakes drifting down onto the dance floor --------
    float spray = 0.;
    for (int l = 0; l < 3; l++) {
      float fl = float(l), sc = 14. + fl * 10.;
      vec2 q = p * sc + vec2(sin(uTime * .4 + fl) * .6, uTime * (.5 + fl * .3) * sc * .1);
      vec2 cell = floor(q), f = fract(q) - .5;
      if (hash(cell + fl * 17.) < .55) continue;
      vec2 c = (hash2(cell + fl) - .5) * .6;
      float r = .07 + .08 * hash(cell + 4.);
      spray = max(spray, smoothstep(r, r * .3, length(f - c)) * (.5 + .2 * fl));
    }
    col = mix(col, vec3(.95) * (.85 + .2 * wash) + fan * .2, spray * s3 * .8);

    // -- the foam itself, rising from the floor -----------------------------
    float level = s3 * (.34 + .05 * sin(uTime * .5)) + .015 * pulse * s3;
    float ridge = .045 * noise(vec2(p.x * 7. + uTime * .25, uTime * .1))
                + .03 * abs(sin(p.x * 23. + uTime * .7 + noise(vec2(p.x * 3., 1.)) * 4.));
    float top = level + ridge;
    float inFoam = smoothstep(top + .006, top - .006, p.y) * step(.001, s3);
    if (inFoam > 0.) {
      // two sizes of packed bubbles, creamy white with soft gloss
      vec2 rb, rs;
      vec3 big = cells(p * 12. + vec2(0., uTime * .05), uTime, rb);
      vec3 small = cells(p * 28. + vec2(3., uTime * .08), uTime * 1.3, rs);
      vec2 B = foamBubble(big, rb), S = foamBubble(small, rs);
      float depth = smoothstep(0., top, top - p.y);         // 0 at the surface
      float shade = mix(.9, 1., smoothstep(0., .7, B.x)) * mix(.97, 1., smoothstep(0., .7, S.x));
      vec3 foam = vec3(.97, .975, 1.) * shade;
      foam *= mix(1., .78, depth);                           // a little shadier lower down
      // big soft patches of stage light drifting across the foam
      vec3 light = hue(uTime * .05 + p.x * .25 + noise(p * 2. + uTime * .1) * .6);
      foam *= mix(vec3(1.), .7 + .45 * light, .4);
      foam += vec3(B.y * .2 + S.y * .05);                    // wet gloss
      foam += hue(big.z + uTime * .1) * .05 * (1. - B.x);   // soap sheen at the walls
      foam += wash * smoothstep(.03, 0., top - p.y) * .25;   // rim light along the top
      foam += fan * .25 + lz * .12;
      col = mix(col, foam, inFoam);
    }

    // bubbles sit on top of everything
    col = mix(col, col + bubbleCol, clamp(bubbleA * 1.2, 0., 1.));

    // soft strobe on the kick, well under 3 flashes a second
    col += vec3(.08) * s3 * pulse * step(.5, fract(uBeat / 8.));

    outColor = vec4(col, 1.);
  }`;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    // put the page back to normal if the shader won't build
    console.warn("canvas mode disabled:", e);
    canvas.before(page); page.removeAttribute("drawable");
    canvas.remove(); spacer.remove();
    document.documentElement.classList.remove("canvas-mode");
    return;
  }
  gl.useProgram(prog);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uPage", "uRes", "uTime", "uBeat", "uStage", "uDark"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  gl.uniform1i(U.uPage, 0);

  let tex = null, W = 0, H = 0;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(canvas.clientWidth * dpr));
    H = Math.max(1, Math.round(canvas.clientHeight * dpr));
    canvas.width = W; canvas.height = H;
    if (tex) gl.deleteTexture(tex);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    canvas.requestPaint();
  };
  new ResizeObserver(resize).observe(canvas);

  // ------------------------------------------------------ scroll -> stages
  // Progress runs 0..3 through the sections: hero, projects, about, contact,
  // party. Each whole step turns one stage fully on.
  const marks = ["#projects", "#about", "#contact", "#party"].map((q) => page.querySelector(q));
  const pageTop = (el) => el.getBoundingClientRect().top + scrollY; // rects follow the canvas transform
  const progress = () => {
    const y = scrollY + innerHeight * 0.6;
    const t = marks.map(pageTop);
    const ramp = (a, b) => Math.min(1, Math.max(0, (y - a) / (b - a)));
    // uncanny over the projects, rave over about, party from contact to the finale
    return [ramp(t[0], t[1]), ramp(t[1], t[2]), ramp(t[2], t[3] + innerHeight * 0.3)];
  };

  // ------------------------------------------------------------ calm mode
  let calm = localStorage.getItem("calm") === "1";
  const setCalm = (on) => {
    calm = on;
    localStorage.setItem("calm", on ? "1" : "0");
    calmBtn.setAttribute("aria-pressed", String(on));
    calmBtn.textContent = on ? "Party mode" : "Calm mode";
    if (on && audio.playing) { audio.stop(); setDrop(false); }
    canvas.requestPaint();
  };
  calmBtn.hidden = false;
  setCalm(calm);
  calmBtn.addEventListener("click", () => setCalm(!calm));

  // --------------------------------------- keep native behaviours working
  // The page no longer scrolls itself, so in-page links and keyboard focus
  // scroll the document to where the element is drawn.
  page.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = a.getAttribute("href") === "#top" ? page : page.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    scrollTo({ top: target === page ? 0 : pageTop(target) - 16, behavior: "smooth" });
  });
  page.addEventListener("focusin", (e) => {
    const r = e.target.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) scrollTo({ top: pageTop(e.target) - innerHeight / 3 });
  });

  // ---------------------------------------------------------------- draw
  const stage = [0, 0, 0];
  const t0 = performance.now();
  canvas.addEventListener("paint", () => {
    const now = (performance.now() - t0) / 1000;
    const target = calm ? [0, 0, 0] : progress();
    // ease between stages while scrolling; calm mode switches off at once
    for (let i = 0; i < 3; i++) stage[i] = calm ? 0 : stage[i] + (target[i] - stage[i]) * 0.12;
    const active = stage.some((s) => s > 0.002) || target.some((s) => s > 0);
    const beat = audio.beat() ?? (now * BPM) / 60;

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, page, {
      sx: 0, sy: scrollY, swidth: canvas.clientWidth, sheight: canvas.clientHeight, width: W, height: H,
    });
    canvas.updateElementGeometry(page, { canvasTransform: new DOMMatrix().translate(0, -scrollY) });

    gl.viewport(0, 0, W, H);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uTime, now);
    gl.uniform1f(U.uBeat, beat);
    gl.uniform3f(U.uStage, stage[0], stage[1], stage[2]);
    gl.uniform1f(U.uDark, document.documentElement.dataset.theme === "dark" ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // keep animating while any effect is on; otherwise only repaint on change
    if (active || audio.playing) canvas.requestPaint();
  });
  addEventListener("scroll", () => canvas.requestPaint(), { passive: true });
})();
