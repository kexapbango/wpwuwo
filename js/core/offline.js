// The offline copy, page side (sw.js): starts the worker, then fetches whatever art is not on the phone yet, two at a time and
// not during Free Roam. Settings > Offline copy shows how far it is. Classic script, loaded after settings.js.
(function () {
  if (!('serviceWorker' in navigator) || !window.caches || !location.protocol.startsWith('http')) return;
  const row = document.createElement('div'); row.className = 'trow';
  row.innerHTML = '<span><b>Offline copy</b><small>Checking…</small></span>';
  document.querySelector('#setOv .wb').appendChild(row);
  const say = t => { row.querySelector('small').textContent = t; };
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const sw = navigator.serviceWorker;

  async function fill() {
    const list = await (await fetch('art-files.json')).json();
    const have = new Set((await (await caches.open('wb-art')).keys()).map(r => r.url));
    const all = Object.entries(list.art), todo = all.filter(([p, h]) => !have.has(new URL(p, location.href).href.split('?')[0] + '?h=' + h));
    let done = all.length - todo.length, failed = 0, i = 0;
    const show = () => say(done < all.length ? `Saving the pictures: ${done} of ${all.length}` : 'Ready: the game opens without a connection.');
    show();
    const work = async () => {
      while (i < todo.length) {
        while (window.FreeRoam && FreeRoam.isOpen()) await nap(3000);
        const [p] = todo[i++];
        try { const r = await fetch(p); await r.blob(); if (!r.ok) throw new Error(r.status); done++; } catch (e) { failed++; }
        show();
      }
    };
    await Promise.all([work(), work()]);
    if (failed) say(`${done} of ${all.length} pictures saved. The rest follow next time you are online.`);
  }

  async function start() {
    await sw.register('sw.js');
    const reg = await sw.ready;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();      // ask the phone not to clear it
    if (!sw.controller) await new Promise(r => sw.addEventListener('controllerchange', r, { once: true }));
    const saved = new Promise(r => sw.addEventListener('message', ev => { if (ev.data === 'saved') r(); }));
    sw.startMessages();
    reg.active.postMessage('first');
    await saved;
    await fill();
  }
  setTimeout(() => start().catch(e => { console.warn(e); say('Not available right now.'); }), 6000);
})();
