// Empty pages of the main menu: Collection (Draw is js/draw.js, Event is js/event.js, Mission is js/mission.js). Each one is a page `p-<id>` opened by its tab button in index.html. The title and the back arrow come from mainmenu.js (`NAMES`).
// Classic script, loaded after js/mainmenu.js. Each page gets its content when the feature is built.
(function () {
  const STUBS = { coll: '' };
  for (const id in STUBS) {
    const pg = document.createElement('div'); pg.className = 'page stub'; pg.id = 'p-' + id;
    pg.innerHTML = id === 'coll' ? '<div class="stile"><button id="cBook" data-go="mBook"><svg viewBox="0 0 24 24"><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/></svg>Card Book</button><button id="cMap"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/></svg>World Map</button></div>' : `<p class="empty">${STUBS[id]}</p>`;
    $('p-shop').before(pg);
  }
  $('cMap').onclick = () => $('tWmap').click();
  $('cBook').onclick = () => $('mBook').click();      // the Card Book window opens over the page
})();
