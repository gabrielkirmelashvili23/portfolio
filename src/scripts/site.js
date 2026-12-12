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
/* Toast */
const toastEl = document.querySelector('.toast');
let toastTimer;
const toast = (text) => {
  if (!toastEl) return;
  clearTimeout(toastTimer);
  toastEl.classList.remove('is-closing');
  toastEl.querySelector('.toast-text').textContent = text;
  toastEl.hidden = false;
  toastTimer = setTimeout(() => {
    toastEl.classList.add('is-closing');
    setTimeout(() => { toastEl.hidden = true; toastEl.classList.remove('is-closing'); }, 300);
  }, 2600);
};

/* Confetti burst (a small canvas, removed when done) */
const confetti = (x, y) => {
  if (reduceMotion) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.append(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const css = getComputedStyle(root);
  const colors = [css.getPropertyValue('--warm'), css.getPropertyValue('--cool'), '#ff4f8b', '#ffd166', '#ffffff'];
  const bits = Array.from({ length: 110 }, () => {
    const a = Math.random() * Math.PI * 2, v = 5 + Math.random() * 9;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 7, r: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, color: colors[(Math.random() * colors.length) | 0], life: 1 };
  });
  const tick = () => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    let alive = false;
    for (const b of bits) {
      b.vy += 0.32; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.rot += b.vr; b.life -= 0.009;
      if (b.life <= 0 || b.y > innerHeight + 20) continue;
      alive = true;
      g.save(); g.globalAlpha = Math.min(1, b.life * 1.5); g.translate(b.x, b.y); g.rotate(b.rot);
      g.fillStyle = b.color.trim() || '#ff5a1f'; g.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2); g.restore();
    }
    alive ? requestAnimationFrame(tick) : c.remove();
  };
  requestAnimationFrame(tick);
};

/* Form: own validation (with a shake), then send */
if (chatForm) chatForm.noValidate = true;
const fieldMsg = (input) => {
  if (input.validity.valueMissing) return input.name === 'email' ? 'Add your email so I can reply.' : input.name === 'name' ? 'What should I call you?' : 'Write a few words about your project.';
  if (input.validity.typeMismatch) return 'That email doesn’t look right.';
  return '';
};
const showFieldError = (input, msg) => {
  const field = input.closest('.field');
  let err = field.querySelector('.field-error');
  if (!err) { err = document.createElement('span'); err.className = 'field-error'; err.id = `${input.name}-error`; field.append(err); input.setAttribute('aria-describedby', err.id); }
  err.textContent = msg;
  field.classList.toggle('is-invalid', !!msg);
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
};
chatForm?.querySelectorAll('input[required], textarea[required]').forEach((input) =>
  input.addEventListener('input', () => { if (input.closest('.field').classList.contains('is-invalid')) showFieldError(input, fieldMsg(input)); }),
);
chatForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = [...chatForm.querySelectorAll('input[required], textarea[required]')].filter((input) => {
    const msg = fieldMsg(input); showFieldError(input, msg); return !!msg;
  });
  if (bad.length) {
    bad[0].focus();
    chatForm.classList.remove('shake'); void chatForm.offsetWidth; chatForm.classList.add('shake');
    return;
  }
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
    const name = (new FormData(chatForm).get('name') || '').toString().split(' ')[0];
    chatForm.reset();
    const done = document.createElement('div');
    done.className = 'chat-done';
    done.innerHTML = '<svg class="check-circle" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><h3></h3><p>Your message is in my inbox. I usually reply within a day.</p><button type="button" class="btn btn-outline btn-sm">Close</button>';
    done.querySelector('h3').textContent = name ? `Thanks, ${name}!` : 'Message sent!';
    done.querySelector('button').addEventListener('click', () => chat.close());
    chatForm.append(done);
    chat.addEventListener('close', () => done.remove(), { once: true });
    const r = btn.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top);
  } catch {
    chatStatus.classList.add('is-err');
    chatStatus.innerHTML = '';
    chatStatus.append('Couldn’t send. Email me at ');
    const a = document.createElement('a');
    a.href = `mailto:${chatForm.action.split('/').pop()}`;
    a.textContent = chatForm.action.split('/').pop();
    chatStatus.append(a);
    chatForm.classList.remove('shake'); void chatForm.offsetWidth; chatForm.classList.add('shake');
  } finally {
    btn.disabled = false;
    btn.innerHTML = label;
  }
});

/* Copy email: icon swaps to a check, toast confirms */
document.querySelectorAll('[data-copy]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add('is-done');
      toast('Email copied');
      setTimeout(() => btn.classList.remove('is-done'), 2000);
    } catch {
      toast(btn.dataset.copy);
    }
  }),
);

/* Nav: highlight that stretches to the next link, then snaps (follows the section on screen) */
const navLinks = [...document.querySelectorAll('.nav-links a')];
const pill = document.querySelector('.nav-pill');
let pillLeft = null;
const movePill = (link) => {
  if (!pill) return;
  if (!link) { pill.classList.remove('is-on'); navLinks.forEach((a) => a.classList.remove('is-active')); return; }
  const box = link.parentElement.getBoundingClientRect(), r = link.getBoundingClientRect();
  const l = r.left - box.left, rr = box.right - r.right;
  pill.classList.toggle('to-right', pillLeft !== null && l > pillLeft);
  pill.classList.toggle('to-left', pillLeft !== null && l < pillLeft);
  if (pillLeft === null) { pill.style.transition = 'none'; requestAnimationFrame(() => (pill.style.transition = '')); }
  pill.style.setProperty('--l', `${l}px`);
  pill.style.setProperty('--r', `${rr}px`);
  pill.classList.add('is-on');
  pillLeft = l;
  navLinks.forEach((a) => a.classList.toggle('is-active', a === link));
};
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = () => {
  const mid = innerHeight * 0.4;
  let current = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) current = s; }
  movePill(current ? navLinks.find((a) => a.getAttribute('href') === `#${current.id}`) : null);
};
addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });
addEventListener('resize', spy);
spy();

/* Mobile menu */
const menuBtn = document.querySelector('[data-menu-btn]');
const menu = document.getElementById('menu');
const closeMenu = () => {
  if (!menu || menu.hidden) return;
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-label', 'Open menu');
  menu.classList.add('is-closing');
  setTimeout(() => { menu.hidden = true; menu.classList.remove('is-closing'); }, 240);
};
menuBtn?.addEventListener('click', () => {
  if (!menu.hidden) return closeMenu();
  menu.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  menuBtn.setAttribute('aria-label', 'Close menu');
  menu.querySelector('a')?.focus({ preventScroll: true });
});
menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
document.addEventListener('click', (e) => { if (menu && !menu.hidden && !e.target.closest('.nav')) closeMenu(); });

/* Text swap in the hero kicker */
const swap = document.querySelector('.swap');
if (swap && !reduceMotion) {
  const words = JSON.parse(swap.dataset.words || '[]');
  let n = 0;
  if (words.length > 1) setInterval(() => {
    if (document.hidden) return;
    const old = swap.querySelector('.swap-word');
    const next = document.createElement('span');
    next.className = 'swap-word is-in';
    n = (n + 1) % words.length;
    next.textContent = words[n];
    swap.append(next);
    requestAnimationFrame(() => requestAnimationFrame(() => { next.classList.remove('is-in'); old.classList.add('is-out'); }));
    setTimeout(() => old.remove(), 600);
  }, 2400);
}

/* Section headings: words rise into place once, when they come on screen */
const splitWords = (el) => {
  let w = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(part);
          const outer = document.createElement('span'); outer.className = 'reveal-word';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--w', w++);
          outer.append(inner); frag.append(outer);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    });
  };
  walk(el);
};
if (!reduceMotion) {
  const heads = document.querySelectorAll('.display, .contact-title');
  heads.forEach(splitWords);
  const ro = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-revealed'); ro.unobserve(e.target); }
  }), { threshold: 0.3 });
  heads.forEach((h) => ro.observe(h));
}

/* Numbers pop in: count up once on screen */
const counters = document.querySelectorAll('[data-count]');
const co = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  co.unobserve(e.target);
  const el = e.target, raw = el.dataset.count;
  const m = raw.match(/^([\d.]+)(.*)$/);
  if (!m || reduceMotion) return;
  const end = parseFloat(m[1]), suffix = m[2], dec = (m[1].split('.')[1] || '').length;
  const t0 = performance.now(), dur = 1400;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - p, 4);
    el.textContent = (end * eased).toFixed(dec) + suffix;
    if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
  };
  el.textContent = (0).toFixed(dec) + suffix;
  requestAnimationFrame(step);
}), { threshold: 0.6 });
counters.forEach((c) => co.observe(c));

/* Skeleton shimmer on video cards until their cover image has loaded */
document.querySelectorAll('.reel-frame video[poster]').forEach((v) => {
  const frame = v.closest('.reel-frame');
  const img = new Image();
  frame.classList.add('is-loading');
  img.onload = img.onerror = () => frame.classList.remove('is-loading');
  img.loading = 'lazy';
  img.src = v.getAttribute('poster');
  if (img.complete) frame.classList.remove('is-loading');
});

/* 3D tilt: the hero phones lean toward the pointer */
const stage = document.querySelector('.hero-stage');
const phones = document.querySelector('.phones');
if (stage && phones && canHover && !reduceMotion) {
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    phones.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
    phones.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
  });
  stage.addEventListener('pointerleave', () => { phones.style.setProperty('--ry', '0deg'); phones.style.setProperty('--rx', '0deg'); });
}