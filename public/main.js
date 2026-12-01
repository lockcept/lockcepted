const portrait = document.querySelector('.portrait');
const image = portrait.querySelector('img');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0;
let angle = 0;
let from = 0;
let target = 0;
let started = 0;
function rotate(now) {
  const progress = Math.min((now - started) / 1100, 1);
  angle = from + (target - from) * (1 - Math.pow(1 - progress, 3));
  image.style.transform = `rotate(${angle}deg)`;
  if (progress < 1) frame = requestAnimationFrame(rotate);
  else {
    frame = 0;
    angle = target = 0;
    image.style.transform = '';
  }
}
function spin() {
  if (reducedMotion.matches) return;
  cancelAnimationFrame(frame);
  from = angle;
  // Additional clicks add a turn, capped to prevent excessive motion.
  target = Math.min(target + 360, (Math.floor(angle / 360) + 3) * 360);
  started = performance.now();
  frame = requestAnimationFrame(rotate);
}
portrait.addEventListener('click', spin);
const sections = [...document.querySelectorAll('.roles > details')];
const nativeExclusive = 'name' in HTMLDetailsElement.prototype;
for (const section of sections) {
  section.querySelector('summary').addEventListener('click', spin);
  section.addEventListener('toggle', () => {
    if (section.open && !nativeExclusive) {
      for (const other of sections) {
        if (other !== section && other.open) other.open = false;
      }
    }
    if (!section.open) {
      for (const video of section.querySelectorAll('video')) video.pause();
    }
  });
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    cancelAnimationFrame(frame);
    frame = angle = target = 0;
    image.style.transform = '';
  }
});

const compactHeader = document.querySelector('.compact-header');
const pageHeader = document.querySelector('main > header');
const backToTop = document.querySelector('.back-to-top');
if (compactHeader && pageHeader && 'IntersectionObserver' in window) {
  const headerObserver = new IntersectionObserver(([entry]) => {
    const headerInView = entry.boundingClientRect.bottom > 0;
    compactHeader.hidden = headerInView;
    if (backToTop) backToTop.hidden = headerInView;
  });
  headerObserver.observe(pageHeader);
}
