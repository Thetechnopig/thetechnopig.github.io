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
if (portrait) {
  const pupils = [...portrait.querySelectorAll(".pupil")].map((el) => ({
    el, x: +el.dataset.x, y: +el.dataset.y,
  }));
  const MAX_X = 7, MAX_Y = 3.5; // how far a pupil can travel, in image pixels
  let target = null, frame = null;

  const render = () => {
    frame = null;
    const ctm = portrait.getScreenCTM();
    if (!ctm) return;
    for (const p of pupils) {
      let ox = 0, oy = 0;
      if (target) {
        // eye centre in screen coordinates
        const cx = ctm.a * p.x + ctm.e, cy = ctm.d * p.y + ctm.f;
        const dx = target.x - cx, dy = target.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, dist / 250);
        ox = (dx / dist) * reach * MAX_X;
        oy = (dy / dist) * reach * MAX_Y;
      }
      p.el.setAttribute("transform", `translate(${p.x + ox} ${p.y + oy})`);
    }
  };
  const look = (x, y) => {
    target = x == null ? null : { x, y };
    if (!frame) frame = requestAnimationFrame(render);
  };

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addEventListener("pointermove", (e) => look(e.clientX, e.clientY), { passive: true });
    document.addEventListener("pointerout", (e) => { if (!e.relatedTarget) look(null); });
    addEventListener("blur", () => look(null));
  }
}
