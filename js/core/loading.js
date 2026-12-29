// The shared loading screen (Loading) and effect sheets unpacked before they are needed (Sheets). Classic script.
(function () {
  // the cover is in index.html, so it is up before any script; it starts with one job: the start-up wait (booted)
  const el = document.getElementById('loading');
  let jobs = 1, spin = null, spins = 0;
  const end = () => { if (!--jobs) el.classList.add('off'); };
  // covers the screen (small: only a turning circle) until the promise settles, at most 8 s
  function wait(job, small) {
    if (!spin) {
      spin = document.createElement('div'); spin.id = 'spin';
      spin.style.cssText = 'position:fixed;left:50%;top:40%;width:34px;height:34px;margin-left:-17px;border:4px solid #0006;border-top-color:#e8cfa4;border-radius:50%;z-index:10001;pointer-events:none;display:none';
      document.body.appendChild(spin);
      spin.animate({ transform: ['rotate(0turn)', 'rotate(1turn)'] }, { duration: 700, iterations: Infinity });
    }
    jobs++;
    if (small) { spins++; spin.style.display = 'block'; }
    else { if (el.classList.contains('off')) el.dataset.kind = 'game'; el.classList.remove('off'); }
    return Promise.race([job, new Promise(r => setTimeout(r, 8000))]).catch(e => console.warn(e))
      .then(() => { if (small && !--spins) spin.style.display = 'none'; end(); });
  }
  const booted = job => job.then(end);      // preload.js, once: what the first screen waits for

  const kept = new Map(), queue = [];      // src -> { bm }, bm null while unpacking; queue: waiting for their first draw
  // imgs = every sheet needed now: the others are freed
  function keep(imgs, small) {
    const want = new Set(imgs.map(i => i.src));
    for (const [src, k] of kept) if (!want.has(src)) { if (k.bm) k.bm.close(); kept.delete(src); }
    const todo = imgs.filter(img => !kept.has(img.src) && kept.set(img.src, { bm: null }));
    if (!todo.length) return;
    wait(Promise.all(todo.map(async img => {
      const k = kept.get(img.src);
      try {
        await img.decode();
        const bm = await createImageBitmap(img);
        if (kept.get(img.src) !== k) return bm.close();      // freed meanwhile
        k.bm = bm;
        await new Promise(done => queue.push({ k, done }));
      } catch (e) { kept.delete(img.src); console.warn('Sheet not unpacked: ' + img.src, e); }
    })), small);
  }
  // after a frame is drawn: draw one new sheet on it, so the phone prepares it now and not at the first cast
  function warm(ctx) {
    const q = queue.shift();
    if (!q) return;
    if (q.k.bm && q.k.bm.width) ctx.drawImage(q.k.bm, 0, 0, 8, 8);
    setTimeout(q.done, 0);
  }
  // what to draw: the unpacked copy when there is one, else the image as before
  const pic = img => (kept.get(img.src) || {}).bm || img;

  window.Loading = { wait, booted, busy: () => jobs > 0 };
  window.Sheets = { keep, warm, pic };
})();
