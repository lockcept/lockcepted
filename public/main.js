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
const cssAnimation = CSS.supports('interpolate-size: allow-keywords') &&
  CSS.supports('selector(details::details-content)');
const animateInJS = !cssAnimation && typeof Element.prototype.animate === 'function';

function pauseVideos(section) {
  for (const video of section.querySelectorAll('video')) video.pause();
}

if (animateInJS) {
  // Native grouping closes immediately; keep closing panels rendered until
  // their animation ends, while accepting at most one expanded target.
  let active = sections.find(section => section.open) || null;
  const transitions = new Map();

  function finish(section, open) {
    const animation = transitions.get(section);
    if (animation) animation.cancel();
    transitions.delete(section);
    section.open = open;
    section.classList.remove('is-animating');
  }

  function setExpanded(section, open) {
    const summary = section.querySelector('summary');
    const detail = section.querySelector('.detail');
    if (!open && detail.contains(document.activeElement)) summary.focus({ preventScroll: true });
    detail.inert = !open;
    if (!open) pauseVideos(section);

    const from = section.getBoundingClientRect().height;
    if (transitions.has(section)) transitions.get(section).cancel();
    transitions.delete(section);
    if (reducedMotion.matches) {
      finish(section, open);
      return;
    }

    if (open) section.open = true;
    const style = getComputedStyle(section);
    const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const to = open ? section.getBoundingClientRect().height :
      summary.getBoundingClientRect().height + borders;
    if (Math.abs(from - to) < 1) {
      finish(section, open);
      return;
    }

    section.classList.add('is-animating');
    const animation = section.animate(
      { height: [from + 'px', to + 'px'] },
      { duration: 220, easing: 'ease', fill: 'both' }
    );
    transitions.set(section, animation);
    animation.onfinish = () => {
      if (transitions.get(section) === animation) finish(section, open);
    };
  }

  for (const section of sections) {
    section.removeAttribute('name');
    section.querySelector('summary').addEventListener('click', event => {
      event.preventDefault();
      spin();
      const previous = active;
      active = previous === section ? null : section;
      if (previous) setExpanded(previous, false);
      if (active) setExpanded(active, true);
    });
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      for (const section of transitions.keys()) finish(section, section === active);
    }
  });
} else {
  for (const section of sections) {
    section.querySelector('summary').addEventListener('click', spin);
    section.addEventListener('toggle', () => {
      if (section.open && !nativeExclusive) {
        for (const other of sections) {
          if (other !== section && other.open) other.open = false;
        }
      }
      if (!section.open) pauseVideos(section);
    });
  }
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
if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
}
if (compactHeader && pageHeader && 'IntersectionObserver' in window) {
  const headerObserver = new IntersectionObserver(([entry]) => {
    const headerInView = entry.boundingClientRect.bottom > 0;
    compactHeader.hidden = headerInView;
    if (backToTop) backToTop.hidden = headerInView;
  });
  headerObserver.observe(pageHeader);
}
