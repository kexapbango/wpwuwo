// Empty pages of the main menu: Collection and Mission (Draw is js/draw.js, Event is js/event.js). Each one is a page `p-<id>` opened by its tab button in index.html. The title and the back arrow come from mainmenu.js (`NAMES`).
// Classic script, loaded after js/mainmenu.js. Each page gets its content when the feature is built.
(function () {
  const STUBS = { coll: '', mission: 'No missions yet.' };
  for (const id in STUBS) {
    const pg = document.createElement('div'); pg.className = 'page stub'; pg.id = 'p-' + id;
    pg.innerHTML = id === 'coll' ? '<div class="stile"><button id="cBook" data-go="mBook"><svg viewBox="0 0 24 24"><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/></svg>Card Book</button></div>' : `<p class="empty">${STUBS[id]}</p>`;
    $('p-shop').before(pg);
  }
  $('cBook').onclick = () => $('mBook').click();      // the Card Book window opens over the page
})();
