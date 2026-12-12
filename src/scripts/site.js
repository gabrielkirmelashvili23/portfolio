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

/* Light / dark switch (light by default, remembered) */
const toggle = document.querySelector('[data-theme-toggle]');
const syncToggle = () => {
  const dark = root.dataset.theme === 'dark';
  toggle?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
};
toggle?.addEventListener('click', () => {
  root.classList.add('theme-anim');
  if (root.dataset.theme === 'dark') delete root.dataset.theme; else root.dataset.theme = 'dark';
  try { localStorage.setItem('theme', root.dataset.theme || 'light'); } catch {}
  syncToggle();
  dispatchEvent(new Event('resize')); // a still (reduced-motion) silk redraws for the new theme
  setTimeout(() => root.classList.remove('theme-anim'), 450);
});
syncToggle();

/* Let's chat: the message is emailed to Gabriel through FormSubmit */
const chat = document.querySelector('.chat');
const chatForm = chat?.querySelector('form');
const chatStatus = chat?.querySelector('.chat-status');
const topicField = chat?.querySelector('[data-chat-topic]');
const messageField = chat?.querySelector('textarea');
document.querySelectorAll('[data-chat]').forEach((el) =>
  el.addEventListener('click', (e) => {
    if (!chat) return;
    e.preventDefault();
    const topic = el.dataset.chat || '';
    topicField.value = topic;
    if (topic && !messageField.value) messageField.value = `Hi Gabriel! I'm interested in the ${topic}. `;
    chatStatus.textContent = '';
    chatStatus.className = 'chat-status';
    chat.showModal();
    root.classList.add('no-scroll');
    setTimeout(() => chat.querySelector('input[name="name"]')?.focus(), 60);
  }),
);
chat?.querySelector('[data-chat-close]').addEventListener('click', () => chat.close());
chat?.addEventListener('click', (e) => { if (e.target === chat) chat.close(); });
chat?.addEventListener('close', () => root.classList.remove('no-scroll'));
chatForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = chatForm.querySelector('button[type="submit"]');
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = 'Sending…';
  chatStatus.className = 'chat-status';
  chatStatus.textContent = '';
  try {
    const res = await fetch(chatForm.dataset.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(chatForm))),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) === 'false') throw new Error(data.message || 'Send failed');
    chatForm.reset();
    chatStatus.classList.add('is-ok');
    chatStatus.textContent = 'Sent! I’ll get back to you soon.';
  } catch {
    chatStatus.classList.add('is-err');
    chatStatus.innerHTML = '';
    chatStatus.append('Couldn’t send. Email me at ');
    const a = document.createElement('a');
    a.href = `mailto:${chatForm.action.split('/').pop()}`;
    a.textContent = chatForm.action.split('/').pop();
    chatStatus.append(a);
  } finally {
    btn.disabled = false;
    btn.innerHTML = label;
  }
});

/* Copy email */
document.querySelectorAll('[data-copy]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    const label = btn.textContent;
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied!'; }
    catch { btn.textContent = btn.dataset.copy; }
    setTimeout(() => (btn.textContent = label), 1800);
  }),
);
