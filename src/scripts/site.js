// Silk interactions. Everything degrades: no JS = a static, readable page.
import { mountSilk } from './silk.js';
import Lenis from 'lenis';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const saveData = !!navigator.connection?.saveData;

/* Smooth, weighted scrolling (wheel and trackpad; touch keeps the phone's own) */
const lenis = reduceMotion ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { offset: -90 }, autoRaf: true });

/* Silk ribbons (the page's one effect) */
const still = reduceMotion || root.dataset.silk === 'off';
document.querySelectorAll('canvas.silk').forEach((c) => mountSilk(c, { still }));

/* Nav, four states:
   top of the page: words only · scrolled: liquid glass and a shadow ·
   past the hero: a smaller bar of icons · scrolling down: slides away, any scroll up brings it back */
const nav = document.querySelector('.nav');
const heroEl = document.querySelector('.hero');
let lastY = scrollY, upTravel = 0;
const onScroll = () => {
  if (!nav) return;
  const y = scrollY, dy = y - lastY; lastY = y;
  const heroEnd = heroEl ? heroEl.offsetTop + heroEl.offsetHeight * 0.72 : innerHeight;
  nav.classList.toggle('is-scrolled', y > 8);
  const compact = y > heroEnd;
  if (compact !== nav.classList.contains('is-compact')) {
    nav.classList.toggle('is-compact', compact);
    pill?.classList.add('is-moving'); // the lens waits while the bar narrows, then reappears in place
    clearTimeout(nav._t);
    nav._t = setTimeout(() => { lens.w = 0; lens.placed = false; spy(); glassMaps(); pill?.classList.remove('is-moving'); }, 720);
  }
  if (dy > 0 && y > innerHeight * 0.6 && canHide()) { nav.classList.add('is-hidden'); upTravel = 0; }
  else if (dy < 0) { upTravel -= dy; if (upTravel > 6 || y < innerHeight * 0.6) nav.classList.remove('is-hidden'); }
  armIdle();
};
/* Reading still: after a few seconds without scrolling the bar slides away too.
   It stays while the pointer is on it, the menu is open, or a link in it has keyboard focus. */
const canHide = () => document.getElementById('menu')?.hidden !== false && !nav.contains(document.activeElement) && !nav.matches(':hover');
let idleTimer;
const armIdle = () => {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (scrollY > innerHeight * 0.6 && canHide()) nav.classList.add('is-hidden'); }, 2600);
};
addEventListener('scroll', onScroll, { passive: true });
nav?.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
nav?.addEventListener('pointerleave', armIdle);
/* The pointer at the top edge of the screen brings it back as well */
if (canHover) addEventListener('pointermove', (e) => { if (e.clientY < 70 && nav?.classList.contains('is-hidden')) { nav.classList.remove('is-hidden'); armIdle(); } }, { passive: true });

/* Hero phones: only the front phone plays (silently, while on screen). A side phone clicked slides
   to the front and starts; the front phone opens full screen, growing out of its own screen. */
const phonesEl = document.querySelector('[data-phones]');
const devices = [...document.querySelectorAll('.device')];
let phonesSeen = false;
const frontPhone = () => devices.find((d) => d.dataset.slot === 'center');
const playFront = () => {
  devices.forEach((d) => {
    const v = d.querySelector('video');
    if (d.dataset.slot === 'center' && phonesSeen && !reduceMotion && !saveData && !document.hidden) {
      if (!v.src) { v.src = v.dataset.src; v.preload = 'auto'; }
      v.play().catch(() => {});
    } else v.pause();
  });
};
if (phonesEl) {
  new IntersectionObserver(([e]) => { phonesSeen = e.isIntersecting; playFront(); }, { threshold: 0.25 }).observe(phonesEl);
  document.addEventListener('visibilitychange', playFront);
  devices.forEach((d) => d.addEventListener('click', () => {
    const front = frontPhone();
    if (d === front) return openVideo(d.dataset.full, d.dataset.title, d.querySelector('.device-screen'));
    const from = d.dataset.slot;
    d.classList.add('is-rising');                 // stays above the others while it travels
    front.dataset.slot = from; d.dataset.slot = 'center';
    front.setAttribute('aria-label', `Show ${front.dataset.title}`);
    d.setAttribute('aria-label', `Play ${d.dataset.title} full screen`);
    setTimeout(() => d.classList.remove('is-rising'), 800);
    playFront();
  }));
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
/* Opens a video with sound; when it comes from a frame on the page it grows out of that frame */
function openVideo(src, title, fromEl) {
  devices.forEach((d) => d.querySelector('video')?.pause());
  const v = document.createElement('video');
  v.src = src;
  v.controls = true;
  v.autoplay = true;
  v.playsInline = true;
  v.setAttribute('aria-label', title || 'Video');
  open(v);
  if (!fromEl || reduceMotion) return;
  const a = fromEl.getBoundingClientRect();
  const place = () => {
    const b = v.getBoundingClientRect();
    if (!b.width) return;
    const s = a.width / b.width;
    v.animate([
      { transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${s})`, borderRadius: `${2.2 / s}rem` },
      { transform: 'none', borderRadius: '1.25rem' },
    ], { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  };
  // A known size at once (the clips are 9:16), so the zoom starts from the first frame
  v.style.aspectRatio = '9 / 16';
  v.style.width = `${Math.min(innerWidth * 0.94, innerHeight * 0.88 * 9 / 16)}px`;
  requestAnimationFrame(place);
}
box.addEventListener('close', playFront);
document.querySelectorAll('[data-video]').forEach((btn) =>
  btn.addEventListener('click', () => {
    btn.querySelector('video')?.pause();
    openVideo(btn.dataset.video, btn.dataset.title, btn);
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

/* Light / dark switch: the new theme is painted over the page in a soft, organic blob */
const toggle = document.querySelector('[data-theme-toggle]');
const syncToggle = () => {
  const light = root.dataset.theme === 'light';
  toggle?.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
};
const flipTheme = () => {
  if (root.dataset.theme === 'light') delete root.dataset.theme; else root.dataset.theme = 'light';
  try { localStorage.setItem('mode', root.dataset.theme || 'dark'); } catch {}
  syncToggle();
  dispatchEvent(new Event('resize')); // a still (reduced-motion) silk redraws for the new theme
};
const blobMask = () => {
  // A wobbly round shape with a feathered edge, new every time, so no two reveals look alike
  const n = 9, pts = [], seed = Math.random() * 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 31 + Math.sin(a * 3 + seed) * 4 + Math.cos(a * 2 - seed * 1.7) * 3.5;
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  let d = '';
  pts.forEach((p, i) => {
    const p0 = pts[(i - 1 + n) % n], p1 = p, p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    if (!i) d += `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><filter id='f' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='2.2'/></filter><path d='${d}Z' fill='#000' filter='url(#f)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
let maskStyle;
toggle?.addEventListener('click', () => {
  if (!document.startViewTransition || reduceMotion) {
    root.classList.add('theme-anim');
    flipTheme();
    setTimeout(() => root.classList.remove('theme-anim'), 450);
    return;
  }
  // The reveal grows from the switch, or from a different corner of the screen each time
  const b = toggle.getBoundingClientRect();
  const spots = [[b.left + b.width / 2, b.top + b.height / 2], [innerWidth * 0.12, innerHeight * 0.9], [innerWidth * 0.88, innerHeight * 0.85], [innerWidth * 0.5, innerHeight * 0.05]];
  const [x, y] = spots[Math.floor(Math.random() * spots.length)];
  maskStyle ??= document.head.appendChild(document.createElement('style'));
  maskStyle.textContent = `::view-transition-new(root){-webkit-mask-image:${blobMask()};mask-image:${blobMask()}}`;
  const vt = document.startViewTransition(flipTheme);
  vt.ready.then(() => {
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2 / 0.62 + 40;
    const frames = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in-out, painted feel
      const s = Math.max(1, R * e);
      frames.push({ maskSize: `${s}px ${s}px`, maskPosition: `${x - s / 2}px ${y - s / 2}px`, webkitMaskSize: `${s}px ${s}px`, webkitMaskPosition: `${x - s / 2}px ${y - s / 2}px` });
    }
    root.animate(frames, { duration: 1050, easing: 'linear', fill: 'both', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
});
syncToggle();
/* Let's talk: the message is emailed to Gabriel through Web3Forms (no per-site activation, built-in spam filter) */
let openedAt = 0;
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
    if (topic && !messageField.value) messageField.value = `Hi Gabriel, I'm interested in the ${topic}. `;
    chatStatus.textContent = '';
    chatStatus.className = 'chat-status';
    chat.showModal();
    openedAt = performance.now();
    root.classList.add('no-scroll');
    lenis?.stop();
    setTimeout(() => chat.querySelector('input[name="name"]')?.focus(), 60);
  }),
);
chat?.querySelector('[data-chat-close]').addEventListener('click', () => chat.close());
chat?.addEventListener('click', (e) => { if (e.target === chat) chat.close(); });
chat?.addEventListener('close', () => { root.classList.remove('no-scroll'); lenis?.start(); });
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
  const fd = new FormData(chatForm);
  const get = (k) => (fd.get(k) || '').toString().trim();
  const name = get('name').split(' ')[0];
  const showDone = (title, text) => {
    chatForm.reset();
    const done = document.createElement('div');
    done.className = 'chat-done';
    done.innerHTML = '<svg class="check-circle" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><h3></h3><p></p><button type="button" class="btn btn-outline btn-sm">Close</button>';
    done.querySelector('h3').textContent = title;
    done.querySelector('p').textContent = text;
    done.querySelector('button').addEventListener('click', () => chat.close());
    chatForm.append(done);
    chat.addEventListener('close', () => done.remove(), { once: true });
    const r = btn.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top);
  };
  /* Bots fill the hidden field or submit within a second of the form opening: they get a quiet "sent" and nothing goes out */
  if (fd.get('botcheck') || performance.now() - openedAt < 1500) return showDone('Message sent', 'Thanks, I usually reply within a day.');
  /* No key yet, or the network fails: hand the message to the visitor's own email app, so nothing is ever lost */
  const viaMail = () => {
    const pkg = get('package');
    const body = `${get('message')}\n\n${get('name')}\n${get('email')}${pkg ? `\nPackage: ${pkg}` : ''}`;
    location.href = `mailto:${chatForm.dataset.to}?subject=${encodeURIComponent(pkg ? `${pkg}, from your portfolio` : 'Collab, from your portfolio')}&body=${encodeURIComponent(body)}`;
    showDone('Almost there', 'Your email app opened with the message filled in. Press send there and it reaches my inbox.');
  };
  const key = chatForm.dataset.key;
  if (!key) return viaMail();
  btn.disabled = true;
  btn.textContent = 'Sending…';
  chatStatus.className = 'chat-status';
  chatStatus.textContent = '';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: key,
        subject: `New message from ${get('name') || 'your portfolio'}`,
        from_name: 'Portfolio contact form',
        replyto: get('email'),
        name: get('name'),
        email: get('email'),
        package: get('package') || undefined,
        message: get('message'),
      }),
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) throw new Error(data.message || 'Send failed');
    showDone(name ? `Thanks, ${name}` : 'Message sent', 'Your message is in my inbox. I usually reply within a day.');
  } catch {
    btn.disabled = false;
    btn.innerHTML = label;
    viaMail();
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

/* Nav: a liquid-glass lens that springs to the section on screen, stretching while it travels */
const navLinks = [...document.querySelectorAll('.nav-links a')];
const pill = document.querySelector('.nav-pill');
const lens = { x: 0, v: 0, target: 0, w: 0, raf: 0, placed: false, last: 0, lock: 0 };
/* A near-critically damped spring, stepped by real frame time so it glides the same at 60 or 120 Hz */
const stepLens = (now) => {
  const dt = Math.min(0.032, lens.last ? (now - lens.last) / 1000 : 1 / 60); lens.last = now;
  const k = 210, c = 27;
  for (let s = 0; s < 2; s++) { const a = -k * (lens.x - lens.target) - c * lens.v; lens.v += a * dt / 2; lens.x += lens.v * dt / 2; }
  const done = Math.abs(lens.x - lens.target) < 0.25 && Math.abs(lens.v) < 3;
  if (done) { lens.x = lens.target; lens.v = 0; }
  pill.style.setProperty('--x', `${lens.x.toFixed(2)}px`);
  pill.style.setProperty('--sx', (1 + Math.min(Math.abs(lens.v) / 3200, 0.12)).toFixed(3));
  lens.raf = done ? 0 : requestAnimationFrame(stepLens);
  if (done) lens.last = 0;
};
const movePill = (link) => {
  if (!pill) return;
  navLinks.forEach((a) => a.classList.toggle('is-active', a === link));
  if (!link) { pill.classList.remove('is-on'); return; }
  const box = link.parentElement.getBoundingClientRect();
  if (!lens.w) { lens.w = Math.max(...navLinks.map((a) => a.getBoundingClientRect().width)) + 6; pill.style.setProperty('--w', `${lens.w}px`); glassMaps(); }
  const r = link.getBoundingClientRect();
  lens.target = r.left - box.left + r.width / 2 - lens.w / 2;
  if (!lens.placed || reduceMotion) { lens.x = lens.target; lens.v = 0; lens.placed = true; pill.style.setProperty('--x', `${lens.x}px`); }
  else if (!lens.raf) lens.raf = requestAnimationFrame(stepLens);
  pill.classList.add('is-on');
};
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = () => {
  if (performance.now() < lens.lock) return;
  const mid = innerHeight * 0.4;
  let current = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) current = s; }
  movePill(current ? navLinks.find((a) => a.getAttribute('href') === `#${current.id}`) : null);
};
/* A click sends the lens straight to the link and holds it there while the page travels,
   instead of hopping through every section on the way */
let unlockTimer;
navLinks.forEach((a) => a.addEventListener('click', () => { lens.lock = performance.now() + 4000; movePill(a); }));
addEventListener('scroll', () => {
  if (lens.lock) { clearTimeout(unlockTimer); unlockTimer = setTimeout(() => { lens.lock = 0; spy(); }, 220); }
  requestAnimationFrame(spy);
}, { passive: true });
addEventListener('resize', () => { lens.w = 0; lens.placed = false; spy(); glassMaps(); });
/* Liquid glass: displacement maps that bend whatever is behind the lens and the nav bar at their edges.
   Chromium renders SVG filters in backdrop-filter; other browsers keep the frosted fallback. */
function glassMap(w, h, band) {
  const c = document.createElement('canvas');
  const W = Math.max(8, Math.round(w)), H = Math.max(8, Math.round(h));
  c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const r = H / 2, hx = W / 2 - r, hy = H / 2 - r;
  const sdf = (x, y) => { const qx = Math.abs(x - W / 2) - hx, qy = Math.abs(y - H / 2) - hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, dist = -sdf(x + 0.5, y + 0.5);
    let dx = 0, dy = 0;
    if (dist > 0 && dist < band) {
      const nx = sdf(x + 1.5, y + 0.5) - sdf(x - 0.5, y + 0.5), ny = sdf(x + 0.5, y + 1.5) - sdf(x + 0.5, y - 0.5), l = Math.hypot(nx, ny) || 1;
      const s = Math.pow(1 - dist / band, 2);
      dx = (-nx / l) * s; dy = (-ny / l) * s;
    }
    d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}
const glassOK = !!window.chrome && !/iP(hone|ad|od)/.test(navigator.userAgent);
let glassTimer;
function glassMaps() {
  if (!glassOK) return;
  clearTimeout(glassTimer);
  glassTimer = setTimeout(() => {
    const set = (id, el, band) => {
      if (!el) return;
      const b = el.getBoundingClientRect();
      if (!b.width) return;
      const fe = document.querySelector(`#${id} feImage`);
      fe.setAttribute('href', glassMap(b.width, b.height, band));
      fe.setAttribute('width', b.width); fe.setAttribute('height', b.height);
    };
    set('lg-lens', pill, 20);
    set('lg-btn', document.querySelector('.contact .btn-ghost-light'), 14);
    set('lg-bar', document.querySelector('.nav-inner'), 16);
    root.classList.add('lg');
  }, 60);
}
spy();
glassMaps();
onScroll();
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
  const textW = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
  const pad = () => parseFloat(getComputedStyle(swap).paddingLeft) * 2;
  if (words.length > 1) setInterval(() => {
    if (document.hidden) return;
    const old = swap.querySelector('.swap-word');
    swap.style.width = `${textW(old) + pad()}px`;
    const next = document.createElement('span');
    next.className = 'swap-word is-in';
    n = (n + 1) % words.length;
    next.textContent = words[n];
    swap.append(next);
    const w = textW(next) + pad();
    requestAnimationFrame(() => requestAnimationFrame(() => { swap.style.width = `${w}px`; next.classList.remove('is-in'); old.classList.add('is-out'); }));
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

/* Scroll-linked moments, all from one eased number per element so they glide instead of stepping:
   the hero copy lifts and softens away, the phones come a little closer, and the About sentence
   fills in word by word while it holds the screen. */
const heroCopy = document.querySelector('.hero-copy');
const heroStage = document.querySelector('.hero-stage');
const focus = document.querySelector('.focus');
const focusText = document.querySelector('[data-focus]');
let words = [];
if (focus && focusText) {
  if (reduceMotion) focus.classList.add('is-still');
  else {
    const parts = focusText.textContent.trim().split(/\s+/);
    focusText.textContent = '';
    words = parts.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'fw' + (/^(UGC|Fashion,|Lifestyle|Tech\.|brands)/.test(w) ? ' fw-hl' : '');
      s.textContent = w;
      focusText.append(s, i < parts.length - 1 ? ' ' : '');
      return s;
    });
    focusText.setAttribute('aria-label', parts.join(' '));
  }
}
if (!reduceMotion) {
  const eased = { hero: 0, focus: 0 };
  let last = 0;
  const loop = (now) => {
    const dt = last ? Math.min(64, now - last) : 16.7; last = now;
    const follow = 1 - Math.pow(1 - 0.14, dt / 16.7);
    const heroGoal = Math.min(1, Math.max(0, scrollY / (innerHeight * 1.1)));
    eased.hero += (heroGoal - eased.hero) * follow;
    if (heroCopy && eased.hero < 1.02) {
      // the hero eases away slowly, so the brands row arrives without a jump
      const p = eased.hero, s = p * p * (3 - 2 * p);
      heroCopy.style.opacity = (1 - s * 0.85).toFixed(3);
      heroCopy.style.transform = `translate3d(0, ${(-s * 48).toFixed(1)}px, 0)`;
      heroCopy.style.filter = s > 0.02 ? `blur(${(s * 3).toFixed(2)}px)` : 'none';
      if (heroStage) heroStage.style.transform = `translate3d(0, ${(-s * 30).toFixed(1)}px, 0)`;
    }
    if (focus && words.length) {
      const r = focus.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) {
        const goal = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
        eased.focus += (goal - eased.focus) * follow;
        const n = words.length, head = eased.focus * (n + 6) * 1.08 - 3;
        words.forEach((w, i) => {
          const o = 0.14 + 0.86 * Math.min(1, Math.max(0, (head - i) / 4));
          const v = o.toFixed(2);
          if (w._o !== v) { w._o = v; w.style.setProperty('--o', v); }
        });
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* Cards and blocks rise out of a soft blur when they reach the screen, a beat apart */
const risers = document.querySelectorAll('.sec-head, .reel, .photo, .offer, .review, .pillars li, .chips, .deal');
const rio = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
risers.forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
  el.style.setProperty('--d', Math.min(sibs.indexOf(el), 6));
  el.classList.add('rise');
  rio.observe(el);
});

/* Finale: the contact block holds still and sinks back while the glass footer slides over it */
const contactEl = document.querySelector('.finale .contact');
const contactIn = document.querySelector('.finale .contact-inner');
const footerEl = document.querySelector('[data-footer]');
const placeStick = () => { if (contactEl) contactEl.style.setProperty('--stick', `${Math.min(0, innerHeight - contactEl.offsetHeight)}px`); };
placeStick(); addEventListener('resize', placeStick); document.fonts?.ready.then(placeStick); addEventListener('load', placeStick);
if (!reduceMotion && footerEl && contactIn) {
  const frame = () => {
    const fr = footerEl.getBoundingClientRect();
    if (fr.top < innerHeight + 40) {
      if (contactEl.offsetHeight !== contactEl._h) { contactEl._h = contactEl.offsetHeight; placeStick(); }
      const p = Math.min(1, Math.max(0, (innerHeight - fr.top) / Math.min(fr.height, innerHeight * 0.9)));
      footerEl.style.setProperty('--p', p.toFixed(3));
      contactIn.style.transform = p > 0 ? `translate3d(0, ${(-p * 60).toFixed(1)}px, 0) scale(${(1 - p * 0.12).toFixed(4)})` : '';
      // the words behind fade out fully, so only the silk shows through the clear glass
      contactIn.style.opacity = Math.max(0, 1 - p * 1.6).toFixed(3);
      contactEl.style.setProperty('--cover', Math.min(1, p * 1.6).toFixed(3));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* Real glass on the footer: a refraction map along its top edge and rounded corners, so the colours
   behind bend like light through a thick pane instead of only blurring (Chromium) */
function footerGlass() {
  if (!glassOK || !footerEl) return;
  const b = footerEl.getBoundingClientRect();
  const W = Math.round(b.width), H = Math.round(b.height);
  if (!W || !H) return;
  const R = parseFloat(getComputedStyle(footerEl).borderTopLeftRadius) || 32, band = 70;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const hx = W / 2 - R, hy = H - R;
  const sdf = (x, y) => { const qx = Math.abs(x - W / 2) - hx, qy = Math.abs(y - H) - hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let dx = 0, dy = 0;
    if (y < band + R || x < band || x > W - band) {
      const dist = -sdf(x + 0.5, y + 0.5);
      if (dist > 0 && dist < band) {
        const nx = sdf(x + 1.5, y + 0.5) - sdf(x - 0.5, y + 0.5), ny = sdf(x + 0.5, y + 1.5) - sdf(x + 0.5, y - 0.5), l = Math.hypot(nx, ny) || 1;
        const t = 1 - dist / band, s = t * t * (3 - 2 * t);
        dx = (-nx / l) * s; dy = (-ny / l) * s;
      }
    }
    d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const fe = document.querySelector('#lg-foot feImage');
  fe.setAttribute('href', c.toDataURL()); fe.setAttribute('width', W); fe.setAttribute('height', H);
  root.classList.add('lg-foot');
}
if ('requestIdleCallback' in window) requestIdleCallback(footerGlass, { timeout: 2500 }); else setTimeout(footerGlass, 1200);
let footTimer; const refoot = () => { clearTimeout(footTimer); footTimer = setTimeout(footerGlass, 300); };
if (footerEl && 'ResizeObserver' in window) new ResizeObserver(refoot).observe(footerEl); else addEventListener('resize', refoot);