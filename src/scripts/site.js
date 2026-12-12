// Silk interactions. Everything degrades: no JS = a static, readable page.
import { mountSilk } from './silk.js';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const saveData = !!navigator.connection?.saveData;

/* Silk ribbons (the page's one effect) */
const still = reduceMotion || root.dataset.silk === 'off';
document.querySelectorAll('canvas.silk').forEach((c) => mountSilk(c, { still }));

/* Nav gets a hairline once the page scrolls */
const nav = document.querySelector('.nav');
const onScroll = () => nav?.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* The big phone plays its clip silently while it's on screen */
const phoneVideo = document.querySelector('.phone-video');
if (phoneVideo && !reduceMotion && !saveData) {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!phoneVideo.src) { phoneVideo.src = phoneVideo.dataset.src; phoneVideo.preload = 'auto'; }
      phoneVideo.play().catch(() => {});
    } else phoneVideo.pause();
  }, { threshold: 0.25 }).observe(phoneVideo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) phoneVideo.pause(); });
}

/* Video cards load their first frame only near the screen */
const lazy = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const v = e.target;
    if (!v.src) { v.src = v.dataset.src; v.preload = 'metadata'; }
    lazy.unobserve(v);
  }),
  { rootMargin: '300px 0px' },
);
document.querySelectorAll('.reel-frame video[data-src]').forEach((v) => lazy.observe(v));
if (canHover && !reduceMotion) {
  document.querySelectorAll('.reel-frame video').forEach((v) => {
    const frame = v.closest('.reel-frame');
    frame.addEventListener('mouseenter', () => { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); });
    frame.addEventListener('mouseleave', () => v.pause());
  });
}

/* Category filter */
const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) =>
  chip.addEventListener('click', () => {
    chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
    const f = chip.dataset.filter;
    document.querySelectorAll('.reel').forEach((card) => {
      card.hidden = f !== 'all' && !JSON.parse(card.dataset.categories).includes(f);
    });
  }),
);

/* Photos: show the rest */
const moreBtn = document.querySelector('[data-more]');
moreBtn?.addEventListener('click', () => {
  const open = moreBtn.getAttribute('aria-expanded') !== 'true';
  document.querySelectorAll('[data-more-item]').forEach((li) => (li.hidden = !open));
  moreBtn.setAttribute('aria-expanded', String(open));
  moreBtn.textContent = open ? 'Show fewer photos' : moreBtn.dataset.label;
  if (!open) document.getElementById('photos')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
});
if (moreBtn) moreBtn.dataset.label = moreBtn.textContent;

/* Lightbox: videos with sound, photos full size */
const box = document.querySelector('.lightbox');
const body = box.querySelector('.lightbox-body');
const open = (node) => { body.replaceChildren(node); box.showModal(); root.classList.add('no-scroll'); };
box.addEventListener('close', () => { body.replaceChildren(); root.classList.remove('no-scroll'); });
box.querySelector('.lightbox-close').addEventListener('click', () => box.close());
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
document.querySelectorAll('[data-video]').forEach((btn) =>
  btn.addEventListener('click', () => {
    btn.querySelector('video')?.pause();
    const v = document.createElement('video');
    v.src = btn.dataset.video;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute('aria-label', btn.dataset.title || 'Video');
    open(v);
  }),
);
document.querySelectorAll('[data-photo]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const img = document.createElement('img');
    img.src = btn.dataset.photo;
    img.alt = btn.querySelector('img')?.alt || '';
    open(img);
  }),
);

/* Copy email */
document.querySelectorAll('[data-copy]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    const label = btn.textContent;
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied!'; }
    catch { btn.textContent = btn.dataset.copy; }
    setTimeout(() => (btn.textContent = label), 1800);
  }),
);
