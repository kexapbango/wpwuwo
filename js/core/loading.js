// The shared loading screen (Loading) and effect sheets unpacked before they are needed (Sheets). Classic script.
(function () {
  let el = null, jobs = 0;
  // covers the screen until the promise settles, at most 8 s
  function wait(job) {
    if (!el) { el = Object.assign(document.createElement('div'), { id: 'loading', innerHTML: '<b>Wanderblade</b>' }); document.body.appendChild(el); }
    jobs++; el.classList.remove('off');
    return Promise.race([job, new Promise(r => setTimeout(r, 8000))]).catch(e => console.warn(e))
      .then(() => { if (!--jobs) el.classList.add('off'); });
  }

  const kept = new Map();      // Image -> its ImageBitmap, null while unpacking
  // imgs = every sheet needed now: the others are freed. warm = the canvas context that will draw them
  function keep(imgs, warm) {
    for (const [img, bm] of kept) if (!imgs.includes(img)) { if (bm) bm.close(); kept.delete(img); }
    const todo = imgs.filter(img => !kept.has(img));
    if (!todo.length) return;
    todo.forEach(img => kept.set(img, null));
    wait(Promise.all(todo.map(async img => {
      try {
        await img.decode();
        const bm = await createImageBitmap(img);
        if (kept.get(img) !== null) return bm.close();      // freed meanwhile
        kept.set(img, bm);
        warm.drawImage(bm, 0, 0, 1, 1);                     // the first draw happens now, not at the cast
      } catch (e) { kept.delete(img); console.warn('Sheet not unpacked: ' + img.src, e); }
    })));
  }
  // what to draw: the unpacked copy when there is one, else the image as before
  const pic = img => kept.get(img) || img;

  window.Loading = { wait, busy: () => jobs > 0 };
  window.Sheets = { keep, pic };
})();
