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
  const pupils = [...portrait.querySelectorAll(".pupil")].map((el) => ({
    el, x: +el.dataset.x, y: +el.dataset.y,
  }));
  // How far a pupil can travel from centre, in image pixels. The eyelids in
  // the drawing hide whatever goes past the edge of the eye.
  const MAX_X = 12, MAX_Y = 6;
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
      tx = (dx / dist) * reach * MAX_X;
      ty = (dy / dist) * reach * MAX_Y;
    }
    // ease toward the target so the movement looks natural
    cur.x += (tx - cur.x) * 0.25;
    cur.y += (ty - cur.y) * 0.25;
    for (const p of pupils) {
      p.el.setAttribute("transform", `translate(${(p.x + cur.x).toFixed(2)} ${(p.y + cur.y).toFixed(2)})`);
    }
    if (Math.abs(tx - cur.x) > 0.05 || Math.abs(ty - cur.y) > 0.05) frame = requestAnimationFrame(tick);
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
