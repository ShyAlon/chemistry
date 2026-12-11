// Floating controls (back, concentration timer, chat) rest at low opacity and turn solid
// while the page scrolls. This module owns the body class the CSS reacts to.
const IDLE_MS = 700;

// Adds 'scrolling' to the body on any scroll, including inside nested scroll boxes, and
// removes it once the page has been still for idleMs. Returns the cleanup function.
export function watchScroll(doc = document, win = window, idleMs = IDLE_MS) {
  let timer;
  const active = () => {
    doc.body.classList.add('scrolling');
    clearTimeout(timer);
    timer = setTimeout(() => doc.body.classList.remove('scrolling'), idleMs);
  };
  // Scroll events do not bubble, so listening in the capture phase is what catches
  // scrolls inside panels and tables, not only the window itself.
  win.addEventListener('scroll', active, { passive: true, capture: true });
  return () => {
    clearTimeout(timer);
    win.removeEventListener('scroll', active, { capture: true });
    doc.body.classList.remove('scrolling');
  };
}
