// Glass Reel interactions. Everything degrades: no JS = static page,
// reduced motion = no loops, no blur morphs, no springs.
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const saveData = !!navigator.connection?.saveData;
const wide = () => innerWidth >= 1024;
let heroStarted = false;

// Real refraction (SVG filter as a backdrop filter) works in Chromium only.
if (navigator.userAgentData?.brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand))) {
  root.classList.add('refract');
}

/* ---------------- Loader: 0–100 %, the mark docks into the nav ---------------- */
function startPage() {
  root.classList.add('ready');
  startHero();
}

(function loader() {
  const box = document.getElementById('loader');
  let seen = false;
  try { seen = sessionStorage.getItem('gk-loaded') === '1'; } catch {}
  if (!box || reduceMotion || seen) {
    box?.classList.add('is-done');
    startPage();
    return;
  }
  const num = document.getElementById('loader-num');
  const mark = document.getElementById('loader-mark');
  const logo = document.getElementById('logo');
  const poster = new Promise((res) => {
    const src = document.querySelector('.hero-clip')?.getAttribute('poster');
    if (!src) return res();
    const img = new Image();
    img.onload = img.onerror = res;
    img.src = src;
  });
  const ready = Promise.race([Promise.all([document.fonts?.ready, poster]), new Promise((r) => setTimeout(r, 1600))]);
  const t0 = performance.now();
  const DUR = 950;
  let done = false;
  ready.then(() => (done = true));
  (function tick(now) {
    const p = Math.min((now - t0) / DUR, done ? 1 : 0.92);
    num.textContent = String(Math.round((1 - (1 - p) ** 3) * 100));
    if (p < 1) return requestAnimationFrame(tick);
    // Dock: fly the big mark onto the nav logo (FLIP), then lift the curtain.
    const a = mark.getBoundingClientRect();
    const b = logo.getBoundingClientRect();
    const s = b.height / a.height;
    mark.animate(
      [{ transform: 'none' }, { transform: `translate(${b.left + (b.width - a.width * s) / 2 - a.left}px, ${b.top - a.top}px) scale(${s})` }],
      { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' },
    );
    setTimeout(() => {
      box.classList.add('is-done');
      try { sessionStorage.setItem('gk-loaded', '1'); } catch {}
      startPage();
    }, 520);
  })(t0);
})();

/* ---------------- Hero: a silent montage of your clips ---------------- */
function startHero() {
  if (heroStarted) return;
  heroStarted = true;
  const clips = [...document.querySelectorAll('.hero-clip')];
  if (!clips.length || reduceMotion || saveData) return; // posters stay as stills
  const pool = wide() ? clips : clips.slice(0, 2); // phones load only two clips
  let i = 0;
  let visible = true;
  const load = (v) => { if (!v.src) { v.src = v.dataset.src; v.preload = 'auto'; } };
  const show = (n) => {
    pool.forEach((v, k) => v.classList.toggle('is-on', k === n));
    const v = pool[n];
    load(v);
    v.currentTime = 0;
    v.play().catch(() => {});
    pool.forEach((o, k) => k !== n && setTimeout(() => o.pause(), 1300));
  };
  show(0);
  if (pool.length > 1) {
    setInterval(() => {
      if (!visible || document.hidden) return;
      i = (i + 1) % pool.length;
      show(i);
    }, 7000);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    const v = pool[i];
    if (visible) v.play().catch(() => {}); else v.pause();
  }).observe(document.querySelector('.hero'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pool[i].pause(); else if (visible) pool[i].play().catch(() => {}); });
}

/* ---------------- Gooey text morph (recording 04) ---------------- */
document.querySelectorAll('[data-goo]').forEach((box) => {
  const words = JSON.parse(box.dataset.goo);
  const a = box.querySelector('.goo-a');
  const b = box.querySelector('.goo-b');
  // Reserve the width of the longest word so nothing shifts.
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  box.appendChild(probe);
  box.style.width = Math.max(...words.map((w) => { probe.textContent = w; return probe.offsetWidth; })) + 6 + 'px';
  probe.remove();
  if (words.length < 2) return;

  if (reduceMotion) {
    let n = 0;
    setInterval(() => {
      n = (n + 1) % words.length;
      a.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], { duration: 500 });
      setTimeout(() => (a.textContent = words[n]), 250);
    }, 2600);
    return;
  }
  const MORPH = 1;
  const HOLD = 1.4;
  b.textContent = words[0]; // the visible word while holding
  a.style.opacity = '0';
  let index = words.length - 1;
  let morph = 0;
  let cooldown = HOLD;
  let last = performance.now();
  let onScreen = true;
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(box);
  const set = (f) => {
    b.style.filter = `blur(${Math.min(8 / f - 8, 100)}px)`;
    b.style.opacity = `${f ** 0.4 * 100}%`;
    const g = 1 - f;
    a.style.filter = `blur(${Math.min(8 / g - 8, 100)}px)`;
    a.style.opacity = `${g ** 0.4 * 100}%`;
  };
  const rest = () => {
    morph = 0;
    b.style.filter = ''; b.style.opacity = '100%';
    a.style.filter = ''; a.style.opacity = '0%';
  };
  (function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - last) / 1000;
    const dt = Math.min(gap, 0.1);
    last = now;
    if (document.hidden || !onScreen) return;
    if (gap > 0.25) {
      // Frames stalled (throttled tab, slow device): never freeze mid-blur, show the next word crisp.
      cooldown -= gap;
      if (cooldown <= 0) {
        index = (index + 1) % words.length;
        a.textContent = words[index];
        b.textContent = words[(index + 1) % words.length];
        cooldown = HOLD;
      }
      rest();
      return;
    }
    const next = cooldown > 0;
    cooldown -= dt;
    if (cooldown <= 0) {
      if (next) {
        index = (index + 1) % words.length;
        a.textContent = words[index];
        b.textContent = words[(index + 1) % words.length];
      }
      morph -= cooldown;
      cooldown = 0;
      let f = morph / MORPH;
      if (f > 1) { cooldown = HOLD; f = 1; }
      set(f);
    } else rest();
  })(last);
});

/* ---------------- Liquid glass lens on a spring (recording 01) ---------------- */
class Lens {
  constructor(bar) {
    this.bar = bar;
    this.el = bar.querySelector('.lens');
    this.x = 0; this.w = 0; this.vx = 0; this.vw = 0; this.tx = 0; this.tw = 0;
    this.running = false;
  }
  to(item, instant = false) {
    if (!item || !this.el) return;
    this.tx = item.offsetLeft;
    this.tw = item.offsetWidth;
    if (instant || reduceMotion || !this.w) {
      this.x = this.tx; this.w = this.tw; this.vx = this.vw = 0;
      if (reduceMotion && this.w) this.el.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 150 });
      this.paint(1);
      return;
    }
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.step(t)); }
  }
  step(now) {
    const gap = (now - this.last) / 1000;
    this.last = now;
    // Frames stalled (slow device, throttled tab): land on the target instead of crawling.
    if (gap > 0.1) { this.x = this.tx; this.w = this.tw; this.vx = this.vw = 0; this.paint(1); this.running = false; return; }
    const dt = Math.min(gap, 1 / 30);
    const K = 380, D = 28;
    this.vx += (K * (this.tx - this.x) - D * this.vx) * dt; this.x += this.vx * dt;
    this.vw += (K * (this.tw - this.w) - D * this.vw) * dt; this.w += this.vw * dt;
    this.paint(1 + Math.min(Math.abs(this.vx) / 5000, 0.08));
    const still = Math.abs(this.tx - this.x) < 0.3 && Math.abs(this.vx) < 2 && Math.abs(this.tw - this.w) < 0.3;
    if (still) { this.x = this.tx; this.w = this.tw; this.paint(1); this.running = false; return; }
    requestAnimationFrame((t) => this.step(t));
  }
  paint(stretch) {
    this.el.style.width = `${this.w}px`;
    this.el.style.transform = `translateX(${this.x}px) scaleX(${stretch})`;
  }
}
const lenses = new Map();
document.querySelectorAll('[data-lens]').forEach((bar) => {
  const lens = new Lens(bar);
  lenses.set(bar, lens);
  const first = bar.querySelector('.lens-item.is-active') || bar.querySelector('.lens-item');
  requestAnimationFrame(() => lens.to(first, true));
  addEventListener('resize', () => lens.to(bar.querySelector('.lens-item.is-active'), true));
  document.fonts?.ready.then(() => lens.to(bar.querySelector('.lens-item.is-active'), true));
  // Arrow keys move between items.
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const items = [...bar.querySelectorAll('.lens-item')];
    const n = items.indexOf(document.activeElement);
    if (n < 0) return;
    e.preventDefault();
    items[(n + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length].focus();
  });
});
const activate = (bar, item) => {
  bar.querySelectorAll('.lens-item').forEach((el) => {
    const on = el === item;
    el.classList.toggle('is-active', on);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on));
    else if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
  });
  lenses.get(bar)?.to(item);
};

/* Video filters */
const filterBar = document.querySelector('.lens-bar');
filterBar?.querySelectorAll('.lens-item').forEach((btn) =>
  btn.addEventListener('click', () => {
    activate(filterBar, btn);
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    const f = btn.dataset.filter;
    document.querySelectorAll('.reel').forEach((card) => {
      card.hidden = f !== 'all' && !JSON.parse(card.dataset.categories).includes(f);
    });
  }),
);

/* Phone tab bar + top nav follow the section on screen */
const tabbar = document.querySelector('.tabbar');
const navLinks = [...document.querySelectorAll('.nav-links a')];
tabbar?.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => activate(tabbar, t)));
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      if (e.target.classList.contains('hero')) {
        // Over the hero no tab applies: clear the lens.
        navLinks.forEach((a) => a.classList.remove('is-active'));
        tabbar?.classList.add('no-active');
        tabbar?.querySelectorAll('.tab').forEach((t) => { t.classList.remove('is-active'); t.removeAttribute('aria-current'); });
        continue;
      }
      tabbar?.classList.remove('no-active');
      const id = e.target.id;
      navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
      const tab = tabbar?.querySelector(`[data-tab="${id}"]`);
      if (tab && !tab.classList.contains('is-active')) activate(tabbar, tab);
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
document.querySelectorAll('main section[id], .hero').forEach((s) => spy.observe(s));
tabbar?.classList.add('no-active');
tabbar?.querySelectorAll('.tab').forEach((t) => t.classList.remove('is-active'));

/* ---------------- Fade-in as things scroll into view ---------------- */
const revealer = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealer.unobserve(e.target); } }),
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));

/* ---------------- Videos load their first frame only near the screen ---------------- */
const loader = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const v = e.target;
    if (!v.src) { v.src = v.dataset.src; v.preload = 'metadata'; }
    if (v.classList.contains('contact-bg') && !reduceMotion && !saveData) v.play().catch(() => {});
    loader.unobserve(v);
  }),
  { rootMargin: '300px 0px' },
);
document.querySelectorAll('.reel-frame video[data-src], .contact-bg[data-src]').forEach((v) => loader.observe(v));

if (canHover && !reduceMotion) {
  document.querySelectorAll('.reel-frame video').forEach((v) => {
    const frame = v.closest('.reel-frame');
    frame.addEventListener('mouseenter', () => { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); });
    frame.addEventListener('mouseleave', () => v.pause());
  });
}

/* ---------------- Lightbox for videos (with sound) and photos ---------------- */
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
addEventListener('lightbox:photo', (e) => {
  const img = document.createElement('img');
  img.src = e.detail.src;
  img.alt = e.detail.alt || '';
  open(img);
});

/* ---------------- Copy email ---------------- */
document.querySelectorAll('[data-copy]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    const label = btn.textContent;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copied!';
    } catch {
      btn.textContent = btn.dataset.copy;
    }
    setTimeout(() => (btn.textContent = label), 1800);
  }),
);
