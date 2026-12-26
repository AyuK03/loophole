// Outlines one part of the page. If it isn't fully visible between `gap` and `floor`, scrolls it to `gap` pixels from the top.
export function mark(selector?: string, gap = 14, scroll = true, floor = innerHeight) {
  document.querySelectorAll(".mark").forEach((e) => e.classList.remove("mark"));
  const el = selector && document.querySelector(selector);
  if (!el) return;
  el.classList.add("mark");
  const { top, bottom } = el.getBoundingClientRect();
  if (scroll && (top < gap || bottom > floor)) scrollTo({ top: top + scrollY - gap, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
