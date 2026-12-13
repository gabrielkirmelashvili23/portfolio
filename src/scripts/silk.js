// Silk ribbon: a small WebGL fragment shader that draws two flowing silk folds,
// warm → pink → cool, after the gradient-ribbon pins on Gabriel's board.
// Renders at reduced resolution (it's soft by nature), pauses off-screen and in
// hidden tabs, and draws one still frame under reduced motion.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
uniform vec2 r;
uniform float t;
uniform vec3 warm;
uniform vec3 cool;
uniform float dark;
const vec3 pink = vec3(1.0, 0.34, 0.56);

float curve(float x, float s) {
  return 0.46 + 0.17 * sin(x * 1.7 + t * 0.19 + s) + 0.06 * sin(x * 3.9 - t * 0.23 + s * 2.1);
}

// One silk band: a soft gaussian body whose thickness breathes along its length
// (so it looks folded), a lit sheen just above the centre, and colour that runs
// warm → pink → cool along the band and darkens towards its underside.
vec4 ribbon(vec2 uv, float xn, float s, float lift, float thick) {
  float d = uv.y - curve(uv.x, s) - lift;
  float w = thick * (0.35 + 0.65 * (0.5 + 0.5 * sin(uv.x * 1.25 + t * 0.13 + s * 1.7)));
  float body = exp(-(d * d) / (w * w));
  float sheen = exp(-pow((d - w * 0.45) / (w * 0.22), 2.0));
  float along = clamp(xn + 0.18 * sin(t * 0.11 + s), 0.0, 1.0);
  vec3 c = mix(warm, pink, smoothstep(0.18, 0.55, along));
  c = mix(c, cool, smoothstep(0.55, 0.95, along));
  c = mix(c, c * vec3(0.72, 0.55, 0.85), smoothstep(0.0, -w, d) * 0.55);
  c += vec3(1.0, 0.95, 0.9) * sheen * (0.35 + 0.25 * dark);
  return vec4(c, body);
}

void main() {
  vec2 uv = gl_FragCoord.xy / r;
  float xn = uv.x;
  uv.x *= (r.x / r.y) * 0.75;
  // composite the folds "over" each other on a transparent canvas (premultiplied)
  vec3 col = vec3(0.0);
  float al = 0.0;
  vec4 a = ribbon(uv, xn, 0.0, 0.0, 0.11);
  float k = a.a * 0.95;
  col = a.rgb * k + col * (1.0 - k); al = k + al * (1.0 - k);
  vec4 b = ribbon(uv, 1.0 - xn, 2.3, -0.09, 0.06);
  k = b.a * (0.7 + 0.2 * dark);
  col = b.rgb * k + col * (1.0 - k); al = k + al * (1.0 - k);
  vec4 c2 = ribbon(uv, xn * 0.8 + 0.2, 4.1, 0.1, 0.035);
  k = c2.a * (0.45 + 0.3 * dark);
  col = c2.rgb * k + col * (1.0 - k); al = k + al * (1.0 - k);
  gl_FragColor = vec4(col, al);
}`;

const hex = (h) => {
  const m = h.trim().replace('#', '');
  const n = parseInt(m.length === 3 ? m.replace(/./g, (c) => c + c) : m, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function mountSilk(canvas, { still = false } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) { canvas.classList.add('silk-fallback'); return; }
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.classList.add('silk-fallback'); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);

  const css = getComputedStyle(document.documentElement);
  const isDark = canvas.dataset.silk === 'dark' || document.documentElement.dataset.theme !== 'light';
  gl.clearColor(0, 0, 0, 0);
  gl.uniform3fv(u('warm'), hex(css.getPropertyValue('--warm') || '#ff5a1f'));
  gl.uniform3fv(u('cool'), hex(css.getPropertyValue('--cool') || '#3557f6'));
  gl.uniform1f(u('dark'), isDark ? 1 : 0);

  const SCALE = 0.5; // half resolution: silk is soft, this saves a lot of GPU
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr * SCALE));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(u('r'), w, h);
  };
  const draw = (time) => { size(); gl.uniform1f(u('t'), time); gl.uniform1f(u('dark'), canvas.dataset.silk === 'dark' || document.documentElement.dataset.theme !== 'light' ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  const start = performance.now() - 18000; // begin mid-flow, not at a flat first frame
  if (still) { draw(18); addEventListener('resize', () => draw(18)); return; }

  let visible = false;
  let raf = 0;
  const loop = (now) => { draw((now - start) / 1000); raf = requestAnimationFrame(loop); };
  const run = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? run() : stop(); }, { rootMargin: '100px' }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
  draw(18);
}
