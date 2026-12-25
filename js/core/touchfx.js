// Touch effect: dark fire and black feathers where the screen is tapped or dragged. Settings > Touch effect (S.noTouchFx).
// Two full-screen canvases that never take input: #fxFire (WebGL flame shader, one scissored box per burst; a 2D glow only
// when WebGL is missing or its context is lost) under #fxFeather (2D feathers and embers). The frame loop runs only while
// something is alive. window.touchFx = { burst(x, y, size), live() }. Classic script, loaded last.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAX = 12, LIFE = .6;
  const fires = [], bits = [];
  const mk = id => { const c = document.createElement('canvas'); c.id = id;
    c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;display:none';
    document.body.appendChild(c); return c; };
  const fc = mk('fxFire'), tc = mk('fxFeather'), t2 = tc.getContext('2d');
  let gl = null, loc = {}, fb = null, dpr = 1, raf = 0, last = 0;

  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  // q: position from the tap in burst radii (y up). k: age 0..1. Output is premultiplied, so the black core covers bright art.
  const FS = `precision mediump float;
uniform vec2 u_c; uniform float u_r, u_k, u_seed;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a*n(p); p *= 2.03; a *= .5; } return v; }
void main(){
  vec2 q = (gl_FragCoord.xy - u_c) / u_r;
  float t = u_k * 2.6;
  vec2 w = q * 2.6 + vec2(u_seed, u_seed - t * 1.6);
  vec2 d = vec2(fbm(w), fbm(w + 5.2)) - .5;
  vec2 s = q + d * .75;
  s.y *= s.y > 0. ? .66 : 1.15;
  s.y -= u_k * .18;
  float grow = .2 + .52 * (1. - pow(1. - u_k, 3.));
  float body = grow - length(s) + (fbm(w * 1.9 - vec2(0., t)) - .5) * 1.05;
  body -= smoothstep(.12, .7, u_k) * (1. - smoothstep(0., grow, length(s))) * .5;   // the middle burns out
  float fade = 1. - smoothstep(.45, 1., u_k);
  float flame = smoothstep(0., .14, body) * fade;
  float rim = flame * (1. - smoothstep(.06, .3, body));
  vec3 col = mix(vec3(.035, .012, .06), vec3(.3, .05, .48), rim);
  col = mix(col, vec3(.74, .4, 1.), pow(rim, 3.));
  float glow = exp(-6. * max(-body, 0.)) * (1. - flame) * fade * .45;
  float ring = smoothstep(.05, 0., abs(length(q) - (.15 + u_k * .78))) * pow(1. - u_k, 2.);
  float spark = exp(-22. * length(q)) * pow(1. - u_k, 4.);
  float edge = 1. - smoothstep(.85, 1.15, max(abs(q.x), abs(q.y) * .8));
  float a = flame * .94;
  vec3 pm = col * a + vec3(.42, .1, .7) * glow + vec3(.8, .6, 1.) * (ring + spark);
  a = clamp(a + glow * .5 + ring * .7 + spark, 0., 1.);
  gl_FragColor = vec4(pm, a) * edge;
}`;

  function init() {
    gl = fc.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['u_c', 'u_r', 'u_k', 'u_seed']) loc[k] = gl.getUniformLocation(pr, k);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
  }
  // A canvas that once gave a WebGL context cannot give a 2D one, so the fallback draws on the feather canvas.
  fc.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; fb = true; });
  fc.addEventListener('webglcontextrestored', () => { fb = null; init(); });
  init();

  // One feather sprite, drawn once: black vane with barbs, a violet rim and glow.
  const feather = document.createElement('canvas'); feather.width = 64; feather.height = 160;
  (function () {
    const g = feather.getContext('2d');
    const vane = () => { g.beginPath(); g.moveTo(34, 6);
      g.bezierCurveTo(52, 30, 54, 82, 40, 122); g.lineTo(34, 116); g.lineTo(33, 134);
      g.bezierCurveTo(18, 122, 9, 86, 17, 58); g.lineTo(23, 66); g.lineTo(19, 46); g.bezierCurveTo(22, 30, 27, 16, 34, 6); g.closePath(); };
    g.shadowColor = '#8b35d6'; g.shadowBlur = 9;
    const gr = g.createLinearGradient(10, 0, 54, 0); gr.addColorStop(0, '#1d1029'); gr.addColorStop(.5, '#08050c'); gr.addColorStop(1, '#22132f');
    vane(); g.fillStyle = gr; g.fill(); g.shadowBlur = 0; g.lineWidth = 2.6; g.strokeStyle = '#a866e8'; g.stroke();
    g.save(); vane(); g.clip(); g.strokeStyle = '#3d2456'; g.lineWidth = 1;
    for (let y = 24; y < 140; y += 8) { g.beginPath(); g.moveTo(32, y); g.quadraticCurveTo(44, y - 5, 56, y - 20); g.moveTo(32, y); g.quadraticCurveTo(20, y - 5, 8, y - 20); g.stroke(); }
    g.restore();
    g.strokeStyle = '#b98ae6'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(34, 10); g.quadraticCurveTo(29, 90, 34, 153); g.stroke();
  })();

  const rnd = (a, b) => a + Math.random() * (b - a);
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    for (const c of [fc, tc]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  }
  // size: 1 = a tap, smaller = the drag trail.
  function burst(x, y, s = 1) {
    if (S.noTouchFx) return;
    const unit = Math.max(34, Math.min(innerWidth, innerHeight) * .15);
    fires.push({ x, y, r: unit * s, t: 0, life: LIFE * (s < 1 ? .7 : 1), seed: rnd(0, 40) });
    if (fires.length > MAX) fires.shift();
    const big = s >= 1, nf = big ? (reduce ? 2 : 5) : 0, ne = big ? (reduce ? 3 : 8) : 1;
    for (let i = 0; i < nf; i++) {
      const a = (i + Math.random() * .8) / nf * Math.PI * 2, v = unit * rnd(3, 4.8);
      bits.push({ f: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - unit * .8, t: 0, life: rnd(.75, 1.15), len: unit * rnd(.62, .95), rot: a + Math.PI / 2, spin: rnd(-3, 3), ph: rnd(0, 6) });
    }
    for (let i = 0; i < ne; i++) {
      const a = rnd(0, Math.PI * 2), v = unit * rnd(1, 3);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - unit, t: 0, life: rnd(.3, .65), len: unit * rnd(.025, .055) });
    }
    if (bits.length > 140) bits.splice(0, bits.length - 140);
    if (!raf) { size(); fc.style.display = tc.style.display = 'block'; last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) * (reduce ? .7 : 1); last = now;
    size();
    for (let i = fires.length - 1; i >= 0; i--) if ((fires[i].t += dt) >= fires[i].life) fires.splice(i, 1);
    for (let i = bits.length - 1; i >= 0; i--) if ((bits[i].t += dt) >= bits[i].life) bits.splice(i, 1);
    t2.setTransform(1, 0, 0, 1, 0, 0); t2.clearRect(0, 0, tc.width, tc.height); t2.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gl) {
      gl.viewport(0, 0, fc.width, fc.height); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
      for (const f of fires) {
        const cx = f.x * dpr, cy = fc.height - f.y * dpr, r = f.r * dpr;
        gl.scissor(Math.floor(cx - r * 1.2), Math.floor(cy - r * 1.5), Math.ceil(r * 2.4), Math.ceil(r * 3));
        gl.uniform2f(loc.u_c, cx, cy); gl.uniform1f(loc.u_r, r); gl.uniform1f(loc.u_k, f.t / f.life); gl.uniform1f(loc.u_seed, f.seed);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    } else for (const f of fires) {
      const k = f.t / f.life, r = f.r * (.3 + .6 * k), g = t2.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, 'rgba(9,3,15,.9)'); g.addColorStop(.6, 'rgba(95,25,150,.6)'); g.addColorStop(1, 'rgba(120,40,190,0)');
      t2.globalAlpha = 1 - k; t2.fillStyle = g; t2.beginPath(); t2.arc(f.x, f.y, r, 0, 7); t2.fill();
    }
    const drag = Math.pow(.08, dt);
    for (const b of bits) {
      const k = b.t / b.life;
      b.vx *= drag; b.vy = b.vy * drag + (b.f ? 190 : -60) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      t2.globalAlpha = Math.min(1, (1 - k) * 2.2);
      if (b.f) {
        b.rot += b.spin * dt;
        const h = b.len, w = h * .5, flip = .6 + .4 * Math.abs(Math.cos(b.t * 6 + b.ph));
        t2.save(); t2.translate(b.x, b.y); t2.rotate(b.rot + Math.sin(b.t * 7 + b.ph) * .35); t2.scale(flip, 1); t2.drawImage(feather, -w / 2, -h / 2, w, h); t2.restore();
      } else {
        const r = b.len * (1 - k * .6);
        t2.fillStyle = 'rgba(150,70,220,.45)'; t2.beginPath(); t2.arc(b.x, b.y, r * 2.2, 0, 7); t2.fill();
        t2.fillStyle = '#e4c4ff'; t2.beginPath(); t2.arc(b.x, b.y, r * .8, 0, 7); t2.fill();
      }
    }
    t2.globalAlpha = 1;
    if (fires.length || bits.length) raf = requestAnimationFrame(frame);
    else { raf = 0; fc.style.display = tc.style.display = 'none'; }
  }

  // Capture phase on window: windows and buttons that stop the event still get the effect. Passive, so scrolling is untouched.
  // Touch events drive the trail on phones (pointer events are cancelled once a list starts to scroll).
  const O = { capture: true, passive: true };
  let px = 0, py = 0;
  const down = (x, y) => { px = x; py = y; burst(x, y); };
  const move = (x, y) => { if (Math.hypot(x - px, y - py) > 26) { px = x; py = y; burst(x, y, .45); } };
  addEventListener('pointerdown', e => { if (e.button === 0) down(e.clientX, e.clientY); }, O);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons & 1) move(e.clientX, e.clientY); }, O);
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, O);

  const box = document.getElementById('touchFxOn');
  if (box) { box.checked = !S.noTouchFx; box.onchange = () => { S.noTouchFx = !box.checked; save(); }; }
  window.touchFx = { burst, live: () => fires.length + bits.length };
})();
