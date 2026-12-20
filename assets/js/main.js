// Theme toggle
const root = document.documentElement;
document.querySelector(".theme-toggle").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
});

// Mobile menu
const toggle = document.querySelector(".nav-toggle");
const list = document.getElementById("nav-list");
const setMenu = (open) => {
  list.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
toggle.addEventListener("click", () => setMenu(!list.classList.contains("open")));
list.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Portrait eyes follow the cursor (or finger)
const portrait = document.querySelector(".portrait");
if (portrait && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // data-reach = how far each pupil can travel left, right, up and down (in
  // image pixels) before it sits in the corner of that eye. The eyelids in
  // the drawing hide whatever goes past the edge of the eye.
  const pupils = [...portrait.querySelectorAll(".pupil")].map((el) => {
    const [l, r, u, d] = el.dataset.reach.split(" ").map(Number);
    return { el, x: +el.dataset.x, y: +el.dataset.y, l, r, u, d };
  });
  // Both eyes look the same way, aimed from the point between them.
  const mid = {
    x: pupils.reduce((a, p) => a + p.x, 0) / pupils.length,
    y: pupils.reduce((a, p) => a + p.y, 0) / pupils.length,
  };
  let pointer = null;
  const cur = { x: 0, y: 0 };
  let frame = null;

  const tick = () => {
    frame = null;
    let tx = 0, ty = 0;
    const ctm = portrait.getScreenCTM();
    if (pointer && ctm) {
      const cx = ctm.a * mid.x + ctm.e, cy = ctm.d * mid.y + ctm.f;
      const dx = pointer.x - cx, dy = pointer.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 120); // full reach once 120px away
      tx = (dx / dist) * reach;
      ty = (dy / dist) * reach;
    }
    // ease toward the target so the movement looks natural
    cur.x += (tx - cur.x) * 0.25;
    cur.y += (ty - cur.y) * 0.25;
    for (const p of pupils) {
      // Move the pupil in the same direction as the cursor, out to where that
      // direction meets the edge of this eye (an ellipse with this eye's
      // left/right/up/down limits). A 45° cursor gives a true 45° glance.
      let ox = 0, oy = 0;
      const m = Math.hypot(cur.x, cur.y);
      if (m > 1e-4) {
        const ux = cur.x / m, uy = cur.y / m;
        const a = ux < 0 ? p.l : p.r, b = uy < 0 ? p.u : p.d;
        const r = (a * b) / Math.hypot(b * ux, a * uy);
        ox = ux * r * m;
        oy = uy * r * m;
      }
      p.el.setAttribute("transform", `translate(${(p.x + ox).toFixed(2)} ${(p.y + oy).toFixed(2)})`);
    }
    if (Math.abs(tx - cur.x) > 0.002 || Math.abs(ty - cur.y) > 0.002) frame = requestAnimationFrame(tick);
  };
  const look = (pt) => {
    pointer = pt;
    if (!frame) frame = requestAnimationFrame(tick);
  };

  addEventListener("pointermove", (e) => look({ x: e.clientX, y: e.clientY }), { passive: true });
  addEventListener("pointerdown", (e) => look({ x: e.clientX, y: e.clientY }), { passive: true });
  addEventListener("scroll", () => pointer && look(pointer), { passive: true });
  document.addEventListener("pointerout", (e) => { if (!e.relatedTarget) look(null); });
  addEventListener("blur", () => look(null));
}

// Portrait blinks every few seconds
if (portrait && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lids = [...portrait.querySelectorAll(".lid")].map((g) => ({
    skin: g.querySelector(".lid-skin"),
    line: g.querySelector(".lid-line"),
    top: +g.dataset.top,
    bottom: +g.dataset.bottom,
  }));
  // amount: 0 = open, 1 = closed
  const setLids = (amount) => {
    for (const l of lids) {
      const h = (l.bottom - l.top) * amount;
      l.skin.setAttribute("height", h.toFixed(2));
      l.line.setAttribute("y", (l.top + h - 2).toFixed(2));
    }
  };
  const CLOSE = 70, HOLD = 40, OPEN = 110; // ms
  const blink = () => new Promise((done) => {
    const start = performance.now();
    const step = (now) => {
      const t = now - start;
      let a;
      if (t < CLOSE) a = t / CLOSE;
      else if (t < CLOSE + HOLD) a = 1;
      else a = Math.max(0, 1 - (t - CLOSE - HOLD) / OPEN);
      setLids(a * a * (3 - 2 * a)); // smoothstep
      if (t < CLOSE + HOLD + OPEN) requestAnimationFrame(step); else { setLids(0); done(); }
    };
    requestAnimationFrame(step);
  });
  const schedule = () => setTimeout(async () => {
    if (!document.hidden) {
      await blink();
      if (Math.random() < 0.2) { await new Promise((r) => setTimeout(r, 120)); await blink(); }
    }
    schedule();
  }, 2500 + Math.random() * 4000);
  schedule();
}
